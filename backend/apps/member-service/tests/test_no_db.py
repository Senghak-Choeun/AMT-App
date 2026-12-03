"""Checks that are decided before any database call: auth, roles, validation, uploads."""
from datetime import date, datetime, timedelta, timezone

import pytest
from pydantic import ValidationError
from beanie.odm.utils.encoder import Encoder

from app.main import app
from app.schemas.member import IdentitySubmission, MemberBase, MemberResponse, MemberUpdate
from app.utils.storage import _sniff_type

API = "/api/v1/members"
PDF = b"%PDF-1.4\n%fake but correctly-signed pdf\n"


# ---------- authentication ----------

async def test_missing_token_rejected(client):
    r = await client.get(f"{API}/me")
    assert r.status_code in (401, 403)


async def test_bad_token_rejected(client):
    r = await client.get(f"{API}/me", headers={"Authorization": "Bearer nope"})
    assert r.status_code == 401


# ---------- authorization ----------

async def test_member_cannot_list_all_users(client, member_headers):
    assert (await client.get(API, headers=member_headers)).status_code == 403


async def test_member_cannot_view_other_profile(client, member_headers):
    assert (await client.get(f"{API}/user-2", headers=member_headers)).status_code == 403


async def test_member_cannot_view_other_document_history(client, member_headers):
    assert (await client.get(f"{API}/user-2/documents", headers=member_headers)).status_code == 403


async def test_member_cannot_download_other_document(client, member_headers):
    r = await client.get(f"{API}/user-2/documents/{'a' * 24}/download", headers=member_headers)
    assert r.status_code == 403


# ---------- profile validation ----------

async def test_empty_profile_update_rejected(client, member_headers):
    assert (await client.patch(f"{API}/me", json={}, headers=member_headers)).status_code == 400


@pytest.mark.parametrize(
    "body",
    [
        {"phone": "abc"},
        {"full_name": "x"},
        {"date_of_birth": (date.today() + timedelta(days=1)).isoformat()},
    ],
)
async def test_invalid_profile_fields_rejected(client, member_headers, body):
    assert (await client.patch(f"{API}/me", json=body, headers=member_headers)).status_code == 422


def test_profile_and_identity_dob_use_backend_dd_mm_yyyy_format():
    assert MemberUpdate.model_validate({"date_of_birth": "17-05-1999"}).date_of_birth == "17-05-1999"
    with pytest.raises(ValidationError):
        MemberUpdate.model_validate({"date_of_birth": "1999-05-17"})

    identity = {
        "full_name": "Test User",
        "phone": "123456789",
        "date_of_birth": "17-05-1999",
        "date_of_birth_address": "Phnom Penh",
        "current_address": "Phnom Penh",
    }
    assert IdentitySubmission.model_validate(identity).date_of_birth == "17-05-1999"


def test_legacy_phone_is_readable_but_updates_stay_validated():
    now = datetime.now(timezone.utc)
    profile = MemberResponse.model_validate(
        {
            "id": "a" * 24,
            "user_id": "user-1",
            "email": "user-1@example.com",
            "role": "member",
            "phone": "852369914",
            "created_at": now,
            "updated_at": now,
        }
    )
    assert profile.phone == "852369914"
    assert MemberBase.model_validate({"phone": profile.phone}).phone == profile.phone


@pytest.mark.parametrize("phone", ["123456789", "0123456789"])
def test_profile_phone_accepts_9_or_10_digits(phone):
    assert MemberUpdate.model_validate({"phone": phone}).phone == phone


@pytest.mark.parametrize("phone", ["12345678", "12345678901", "+85512345678"])
def test_profile_phone_rejects_non_9_or_10_digit_values(phone):
    with pytest.raises(ValueError):
        MemberUpdate.model_validate({"phone": phone})


# ---------- upload validation ----------

async def _upload(client, headers, content=PDF, filename="a.pdf", **form):
    data = {"title": "Diploma", **form}
    return await client.post(
        f"{API}/me/documents", headers=headers, data=data, files={"file": (filename, content)}
    )


async def test_upload_requires_title(client, member_headers):
    r = await client.post(
        f"{API}/me/documents", headers=member_headers, files={"file": ("a.pdf", PDF)}
    )
    assert r.status_code == 422


async def test_upload_rejects_wrong_file_type(client, member_headers):
    r = await _upload(client, member_headers, content=b"MZ\x90\x00 not a document", filename="evil.pdf")
    assert r.status_code == 415  # extension says pdf, content says otherwise


async def test_upload_rejects_empty_file(client, member_headers):
    assert (await _upload(client, member_headers, content=b"")).status_code == 400


async def test_upload_rejects_oversized_file(client, member_headers):
    big = PDF + b"0" * (5 * 1024 * 1024)
    assert (await _upload(client, member_headers, content=big)).status_code == 413


async def test_upload_rejects_future_document_date(client, member_headers):
    future = (date.today() + timedelta(days=2)).isoformat()
    assert (await _upload(client, member_headers, document_date=future)).status_code == 422


def test_sniff_detects_real_types():
    assert _sniff_type(PDF) == (".pdf", "application/pdf")
    assert _sniff_type(b"\xff\xd8\xff\xe0rest")[0] == ".jpg"
    assert _sniff_type(b"\x89PNG\r\n\x1a\nrest")[0] == ".png"
    assert _sniff_type(b"RIFF\x00\x00\x00\x00WEBPrest")[0] == ".webp"
    assert _sniff_type(b"<html>") is None


# ---------- routing ----------

def test_me_routes_registered_before_user_id_routes():
    # "/me" must win over "/{user_id}", otherwise "me" would be read as a user id.
    paths = list(app.openapi()["paths"])
    assert paths.index(f"{API}/me") < paths.index(f"{API}/{{user_id}}")
    assert paths.index(f"{API}/me/documents") < paths.index(f"{API}/{{user_id}}/documents")
    assert paths.index(f"{API}/me/documents/{{document_id}}/download") < paths.index(
        f"{API}/{{user_id}}/documents/{{document_id}}/download"
    )


# ---------- date-of-birth API format ----------

def test_date_of_birth_uses_dd_mm_yyyy_format_when_stored_and_returned():
    encoded = Encoder().encode(MemberBase(date_of_birth=date(1999, 5, 17)))
    assert encoded["date_of_birth"] == "17-05-1999"
    now = datetime.now(timezone.utc)
    resp = MemberResponse.model_validate(
        {**encoded, "id": "a" * 24, "user_id": "u", "email": "u@example.com", "role": "member",
         "created_at": now, "updated_at": now}
    )
    assert resp.date_of_birth == "17-05-1999"
