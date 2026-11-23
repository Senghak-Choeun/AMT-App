import re

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from beanie.operators import Or, RegEx
from pymongo.errors import DuplicateKeyError

from app.api.deps import get_current_user, require_admin, require_self_or_admin
from app.core.security import CurrentUser
from app.database.models import Member, MemberDocument
from app.schemas.member import IdentityReview, IdentitySubmission, MemberResponse, MemberUpdate
from beanie import PydanticObjectId
from app.utils.enums import DocumentType
from app.utils.helpers import utcnow

router = APIRouter(prefix="/members", tags=["Members"])


async def _get_or_create_member(user: CurrentUser) -> Member:
    """Profiles are created lazily from the JWT claims the first time a user shows up."""
    member = await Member.find_one(Member.user_id == user.id)
    if member is None:
        member = Member(user_id=user.id, email=user.emailid, role=user.role)
        if user.name:
            member.full_name = user.name
        if user.mobile:
            member.phone = user.mobile
        try:
            await member.insert()
        except DuplicateKeyError:  # two first requests raced; the other one won
            member = await Member.find_one(Member.user_id == user.id)
            if member is None:
                raise
        return member
    changed = member.email != user.emailid or member.role != user.role
    if member.email != user.emailid or member.role != user.role:
        member.email, member.role = user.emailid, user.role
    if not member.full_name and user.name:
        member.full_name = user.name
        changed = True
    if not member.phone and user.mobile:
        member.phone = user.mobile
        changed = True
    if changed:
        member.updated_at = utcnow()
        await member.save()
    return member


async def _get_or_404(user_id: str) -> Member:
    member = await Member.find_one(Member.user_id == user_id)
    if member is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
    return member


# ---------- Any logged-in user: own profile ----------
# NOTE: "/me" routes are declared before "/{user_id}" so "me" is never read as an id.

@router.get("/me", response_model=MemberResponse)
async def get_my_profile(user: CurrentUser = Depends(get_current_user)):
    return await _get_or_create_member(user)


@router.patch("/me", response_model=MemberResponse)
async def update_my_profile(
    payload: MemberUpdate, user: CurrentUser = Depends(get_current_user)
):
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No fields to update")
    member = await _get_or_create_member(user)
    if member.identity_status == "verified" and any(
        field in changes and changes[field] != getattr(member, field)
        for field in ("full_name", "phone")
    ):
        raise HTTPException(status.HTTP_409_CONFLICT, "Verified identity details must be changed through identity verification")
    for field, value in changes.items():
        setattr(member, field, value)
    member.updated_at = utcnow()
    await member.save()
    return member


@router.post("/me/identity", response_model=MemberResponse)
async def submit_identity(payload: IdentitySubmission, user: CurrentUser = Depends(get_current_user)):
    document_ids = list(payload.member_document_ids)
    if payload.member_document_id:
        document_ids.insert(0, payload.member_document_id)
    document_ids = list(dict.fromkeys(document_ids))
    if not document_ids:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Upload your passport or national ID first")
    if len(document_ids) > 5:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "A maximum of 5 identity documents is allowed")

    documents = []
    for raw_document_id in document_ids:
        try:
            document_id = PydanticObjectId(raw_document_id)
        except Exception as exc:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Invalid member document id") from exc
        document = await MemberDocument.get(document_id)
        if document is None or document.user_id != user.id or document.doc_type != DocumentType.ID_DOCUMENT:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Upload your passport or national ID first")
        documents.append(document)

    member = await _get_or_create_member(user)
    member.identity_submitted_name = payload.full_name.strip()
    member.identity_submitted_phone = payload.phone
    member.identity_submitted_date_of_birth = payload.date_of_birth
    member.identity_submitted_date_of_birth_address = payload.date_of_birth_address.strip()
    member.identity_submitted_current_address = payload.current_address.strip()
    member.identity_document_id = str(documents[0].id)
    member.full_name = payload.full_name.strip()
    member.phone = payload.phone
    member.date_of_birth = payload.date_of_birth
    member.date_of_birth_address = payload.date_of_birth_address.strip()
    member.current_address = payload.current_address.strip()
    member.address = payload.current_address.strip()
    member.identity_status = "verified"
    member.is_verified = True
    member.updated_at = utcnow()
    await member.save()
    return member


@router.patch("/{user_id}/identity-review", response_model=MemberResponse)
async def review_identity(user_id: str, payload: IdentityReview, user: CurrentUser = Depends(require_admin)):
    member = await _get_404(user_id)
    if member.identity_status != "pending" or not member.identity_document_id:
        raise HTTPException(status.HTTP_409_CONFLICT, "No identity submission is pending review")
    if payload.approved:
        member.full_name = member.identity_submitted_name
        member.phone = member.identity_submitted_phone
        member.date_of_birth = member.identity_submitted_date_of_birth
        member.date_of_birth_address = member.identity_submitted_date_of_birth_address
        member.current_address = member.identity_submitted_current_address
        member.address = member.identity_submitted_current_address
        member.identity_status = "verified"
        member.is_verified = True
    else:
        member.identity_status = "rejected"
        member.is_verified = False
    member.updated_at = utcnow()
    await member.save()
    return member


# ---------- Admin: view all users ----------

@router.get("", response_model=list[MemberResponse])
async def list_members(
    response: Response,
    q: str | None = Query(None, min_length=1, max_length=100, description="Search name or email"),
    role: str | None = Query(None, description="Filter by role, e.g. admin or member"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    _: CurrentUser = Depends(require_admin),
):
    conditions = []
    if q:
        pattern = re.escape(q)  # user input is matched literally, never as a regex
        conditions.append(
            Or(RegEx(Member.full_name, pattern, "i"), RegEx(Member.email, pattern, "i"))
        )
    if role:
        conditions.append(Member.role == role)
    query = Member.find(*conditions)
    response.headers["X-Total-Count"] = str(await query.count())
    return await query.sort("-created_at").skip(skip).limit(limit).to_list()


# ---------- Admin (any member) or the member themselves: view profile ----------

@router.get("/{user_id}", response_model=MemberResponse)
async def get_member_profile(
    user_id: str, _: CurrentUser = Depends(require_self_or_admin)
):
    return await _get_or_404(user_id)
