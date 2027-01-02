import importlib

from fastapi.testclient import TestClient

from app import login_limit, main

MEDIA = {"title": "Inception", "type": "film", "status": "completed"}


def login(client, password, email="anna@example.com"):
    return client.post("/auth/login", json={"email": email, "password": password})


def test_login(client):
    assert login(client, "password").status_code == 200
    assert login(client, "sbagliata").status_code == 401


def test_login_limit(client):
    for _ in range(login_limit.MAX_ATTEMPTS):
        assert login(client, "sbagliata").status_code == 401

    blocked = login(client, "password", "ANNA@example.com")
    assert blocked.status_code == 429
    assert "retry-after" in blocked.headers
    assert login(client, "password", "bruno@example.com").status_code == 200


def test_login_limit_expires(client, monkeypatch):
    for _ in range(login_limit.MAX_ATTEMPTS):
        login_limit.register_attempt("anna@example.com")
    now = login_limit.time.monotonic()
    monkeypatch.setattr(
        login_limit.time, "monotonic", lambda: now + login_limit.WINDOW_SECONDS + 1
    )
    assert login_limit.register_attempt("anna@example.com")


def test_successful_login_resets_limit(client):
    for _ in range(login_limit.MAX_ATTEMPTS - 1):
        login(client, "sbagliata")
    assert login(client, "password").status_code == 200
    assert login(client, "sbagliata").status_code == 401


def test_media_crud(client, auth):
    headers = auth("anna")
    created = client.post(
        "/media/", json={**MEDIA, "visto_il": "2026-01-02"}, headers=headers
    )
    assert created.status_code == 200
    url = f"/media/{created.json()['id']}"

    updated = client.put(url, json={"year": 2010}, headers=headers).json()
    assert (updated["year"], updated["visto_il"]) == (2010, "2026-01-02")

    assert client.delete(url, headers=headers).status_code == 200
    assert client.get("/media/", headers=headers).json() == []


def test_users_are_isolated(client, auth):
    created = client.post("/media/", json=MEDIA, headers=auth("anna")).json()
    url = f"/media/{created['id']}"
    other = auth("bruno")

    assert client.get("/media/", headers=other).json() == []
    assert client.get(url, headers=other).status_code == 404
    assert client.put(url, json={"year": 2000}, headers=other).status_code == 404
    assert client.delete(url, headers=other).status_code == 404


def test_demo_is_read_only(client, auth):
    demo = auth("demo")
    assert client.get("/media/", headers=demo).status_code == 200
    assert client.post("/media/", json=MEDIA, headers=demo).status_code == 403
    assert client.put("/media/1", json=MEDIA, headers=demo).status_code == 403
    assert client.delete("/media/1", headers=demo).status_code == 403
    nickname = client.patch("/auth/me/nickname", json={"nickname": "x2"}, headers=demo)
    assert nickname.status_code == 403


def test_sync_only_available_locally(client, auth, monkeypatch):
    assert client.post("/admin/sync", headers=auth("demo")).status_code == 403

    monkeypatch.setenv("ENV", "production")
    try:
        production = TestClient(importlib.reload(main).app)
        assert production.post("/admin/sync").status_code == 404
        assert production.post("/admin/sync", headers=auth("anna")).status_code == 404
    finally:
        monkeypatch.undo()
        importlib.reload(main)


def test_tmdb_link(client, auth):
    headers = auth("anna")
    plain = client.post("/media/", json=MEDIA, headers=headers).json()
    assert (plain["tmdb_id"], plain["tmdb_type"]) == (None, None)

    url = f"/media/{plain['id']}"
    link = {"tmdb_id": 36657, "tmdb_type": "movie"}
    linked = client.put(url, json=link, headers=headers).json()
    assert (linked["tmdb_id"], linked["tmdb_type"]) == (36657, "movie")

    # Le altre modifiche non toccano il collegamento
    assert client.put(url, json={"year": 2000}, headers=headers).json()["tmdb_id"] == 36657

    for bad in ({"tmdb_id": 1}, {"tmdb_id": 1, "tmdb_type": "person"}):
        assert client.put(url, json=bad, headers=headers).status_code == 422

    unlink = {"tmdb_id": None, "tmdb_type": None}
    assert client.put(url, json=unlink, headers=headers).json()["tmdb_id"] is None
