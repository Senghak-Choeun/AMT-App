from datetime import date, datetime
import unicodedata

from beanie import PydanticObjectId
from pydantic import BaseModel, ConfigDict, Field, field_validator

PHONE_PATTERN = r"^0[0-9]{9,10}$"
DOB_PATTERN = r"^(0[1-9]|[12][0-9]|3[01])-(0[1-9]|1[0-2])-[0-9]{4}$"


class MemberBase(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = None
    address: str | None = Field(default=None, min_length=2, max_length=300)
    date_of_birth: str | None = Field(default=None, pattern=DOB_PATTERN)
    date_of_birth_address: str | None = Field(default=None, min_length=2, max_length=300)
    current_address: str | None = Field(default=None, min_length=2, max_length=300)
    profile_image: str | None = Field(default=None, max_length=7_000_000)

    @field_validator("full_name")
    @classmethod
    def check_full_name(cls, value: str | None) -> str | None:
        if value is not None:
            if not value or any(
                not (unicodedata.category(char).startswith("L")
                     or unicodedata.category(char).startswith("M")
                     or char == " ")
                for char in value
            ):
                raise ValueError("full_name can only contain letters and spaces")
        return value

    @field_validator("date_of_birth", mode="before")
    @classmethod
    def check_dob(cls, value: str | date | datetime | None) -> str | None:
        if value is not None:
            if isinstance(value, datetime):
                value = value.strftime("%d-%m-%Y")
            elif isinstance(value, date):
                value = value.strftime("%d-%m-%Y")
            try:
                parsed = datetime.strptime(value, "%d-%m-%Y").date()
            except ValueError:
                raise ValueError("date_of_birth must be a valid DD-MM-YYYY date")
            if parsed > datetime.now().date():
                raise ValueError("date_of_birth cannot be in the future")
        return value


class MemberUpdate(MemberBase):
    """Self-service profile edit. Send only the fields to change; null clears a field."""
    phone: str | None = Field(default=None, pattern=PHONE_PATTERN)


class IdentitySubmission(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(pattern=PHONE_PATTERN)
    date_of_birth: str = Field(pattern=DOB_PATTERN)
    date_of_birth_address: str = Field(min_length=2, max_length=300)
    current_address: str = Field(min_length=2, max_length=300)
    member_document_id: str | None = None
    member_document_ids: list[str] = Field(default_factory=list, max_length=5)

    @field_validator("member_document_ids")
    @classmethod
    def validate_document_ids(cls, value: list[str]) -> list[str]:
        if len(value) > 5:
            raise ValueError("A maximum of 5 identity documents is allowed")
        return value

    @field_validator("full_name")
    @classmethod
    def check_identity_name(cls, value: str) -> str:
        if any(
            not (unicodedata.category(char).startswith("L")
                 or unicodedata.category(char).startswith("M")
                 or char == " ")
            for char in value
        ):
            raise ValueError("full_name can only contain letters and spaces")
        return value

    @field_validator("date_of_birth")
    @classmethod
    def check_identity_dob(cls, value: str) -> str:
        try:
            parsed = datetime.strptime(value, "%d-%m-%Y").date()
        except ValueError as exc:
            raise ValueError("date_of_birth must be a valid DD-MM-YYYY date") from exc
        if parsed > datetime.now().date():
            raise ValueError("date_of_birth cannot be in the future")
        return value


class IdentityReview(BaseModel):
    approved: bool


class MemberResponse(MemberBase):
    id: PydanticObjectId
    user_id: str
    email: str
    role: str
    identity_status: str = "unverified"
    is_verified: bool = False
    identity_document_id: str | None = None
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)
