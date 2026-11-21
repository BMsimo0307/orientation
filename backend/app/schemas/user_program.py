from pydantic import BaseModel, ConfigDict


class UserProgramResponse(BaseModel):
    id: int
    user_id: int
    program_id: int
    program_name: str = ""
    institution_name: str = ""

    model_config = ConfigDict(from_attributes=True)