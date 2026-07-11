from pydantic import BaseModel
from typing import Optional

class ContactAdd(BaseModel):
    phone_number: Optional[str] = None
    username: Optional[str] = None
