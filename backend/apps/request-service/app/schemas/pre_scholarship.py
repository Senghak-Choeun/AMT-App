from datetime import date

from beanie import PydanticObjectId
from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.common import RequestMeta
from app.utils.enums import Gender, ScholarshipType


class ScholarshipFamilyMember(BaseModel):
    name: str = Field(default="", max_length=100)
    relationship: str = Field(default="", max_length=50)
    age: int | None = Field(default=None, ge=0, le=120)
    occupation: str = Field(default="", max_length=100)
    monthly_income: float | None = Field(default=None, ge=0)


class ScholarshipAcademicRecord(BaseModel):
    school_year: str = Field(default="", max_length=20)
    school_name: str = Field(default="", max_length=150)
    grade_level: str = Field(default="", max_length=30)
    subject: str = Field(default="", max_length=100)
    score: float | None = Field(default=None, ge=0, le=100)


class ScholarshipPersonalDetails(BaseModel):
    khmer_name: str = Field(default="", max_length=100)
    national_id: str = Field(default="", max_length=50)
    province: str = Field(default="", max_length=100)
    district: str = Field(default="", max_length=100)
    commune: str = Field(default="", max_length=100)
    village: str = Field(default="", max_length=100)
    marital_status: str = Field(default="", max_length=30)
    photo_url: str | None = Field(default=None, max_length=500)


class ScholarshipParentDetails(BaseModel):
    father_name: str = Field(default="", max_length=100)
    father_occupation: str = Field(default="", max_length=100)
    father_phone: str = Field(default="", max_length=30)
    father_status: str = Field(default="", max_length=30)
    mother_name: str = Field(default="", max_length=100)
    mother_occupation: str = Field(default="", max_length=100)
    mother_phone: str = Field(default="", max_length=30)
    mother_status: str = Field(default="", max_length=30)
    lives_with_parent: bool | None = None
    receives_parent_support: bool | None = None


class ScholarshipEducationDetails(BaseModel):
    school_type: str = Field(default="", max_length=60)
    school_province: str = Field(default="", max_length=100)
    school_district: str = Field(default="", max_length=100)
    study_program: str = Field(default="", max_length=150)
    intended_major: str = Field(default="", max_length=150)
    graduation_year: str = Field(default="", max_length=10)


class ScholarshipQuestionnaire(BaseModel):
    previously_received_scholarship: bool | None = None
    willing_to_maintain_academic_standing: bool | None = None
    financial_need: str = Field(default="", max_length=1500)
    career_goal: str = Field(default="", max_length=1500)


class ScholarshipApplicationDetails(BaseModel):
    personal: ScholarshipPersonalDetails = Field(default_factory=ScholarshipPersonalDetails)
    family_members: list[ScholarshipFamilyMember] = Field(default_factory=list, max_length=30)
    parents: ScholarshipParentDetails = Field(default_factory=ScholarshipParentDetails)
    education: ScholarshipEducationDetails = Field(default_factory=ScholarshipEducationDetails)
    academic_records: list[ScholarshipAcademicRecord] = Field(default_factory=list, max_length=100)
    questionnaire: ScholarshipQuestionnaire = Field(default_factory=ScholarshipQuestionnaire)


class PreScholarshipBase(BaseModel):  # also the body for "send request"
    scholarship_type: ScholarshipType
    academic_year: str = Field(pattern=r"^\d{4}-\d{4}$", examples=["2026-2027"])
    full_name: str = Field(min_length=2, max_length=100)
    date_of_birth: date
    gender: Gender
    phone: str = Field(pattern=r"^\+?[0-9\s-]{8,15}$")
    address: str = Field(min_length=5, max_length=300)
    school_name: str = Field(min_length=2, max_length=150)
    grade_level: str = Field(min_length=1, max_length=30)
    guardian_name: str = Field(min_length=2, max_length=100)
    guardian_phone: str = Field(pattern=r"^\+?[0-9\s-]{8,15}$")
    guardian_relationship: str = Field(min_length=2, max_length=50)
    monthly_family_income: float | None = Field(default=None, ge=0)  # need_based
    number_of_dependents: int = Field(default=0, ge=0)
    academic_average: float | None = Field(default=None, ge=0, le=100)  # merit
    achievements: list[str] = []
    statement: str = Field(min_length=20, max_length=1500)
    document_urls: list[str] = Field(default_factory=list, max_length=30)
    consent_accepted: bool = False
    application_details: ScholarshipApplicationDetails = Field(default_factory=ScholarshipApplicationDetails)

    @model_validator(mode="after")
    def check_type_requirements(self):
        if (
            self.scholarship_type == ScholarshipType.NEED_BASED
            and self.monthly_family_income is None
        ):
            raise ValueError(
                "monthly_family_income is required for need_based scholarships"
            )
        if (
            self.scholarship_type == ScholarshipType.MERIT
            and self.academic_average is None
        ):
            raise ValueError(
                "academic_average is required for merit scholarships"
            )
        return self


class PreScholarshipUpdate(BaseModel):
    scholarship_type: ScholarshipType | None = None
    academic_year: str | None = Field(default=None, pattern=r"^\d{4}-\d{4}$")
    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    date_of_birth: date | None = None
    gender: Gender | None = None
    phone: str | None = Field(default=None, pattern=r"^\+?[0-9\s-]{8,15}$")
    address: str | None = Field(default=None, min_length=5, max_length=300)
    school_name: str | None = Field(default=None, min_length=2, max_length=150)
    grade_level: str | None = Field(default=None, min_length=1, max_length=30)
    guardian_name: str | None = Field(default=None, min_length=2, max_length=100)
    guardian_phone: str | None = Field(
        default=None, pattern=r"^\+?[0-9\s-]{8,15}$"
    )
    guardian_relationship: str | None = Field(
        default=None, min_length=2, max_length=50
    )
    monthly_family_income: float | None = Field(default=None, ge=0)
    number_of_dependents: int | None = Field(default=None, ge=0)
    academic_average: float | None = Field(default=None, ge=0, le=100)
    achievements: list[str] | None = None
    statement: str | None = Field(default=None, min_length=20, max_length=1500)
    document_urls: list[str] | None = Field(default=None, max_length=30)
    consent_accepted: bool | None = None
    application_details: ScholarshipApplicationDetails | None = None


class PreScholarshipResponse(PreScholarshipBase, RequestMeta):
    id: PydanticObjectId
    model_config = ConfigDict(from_attributes=True)
