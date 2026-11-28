from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator


Identifier = Annotated[str, StringConstraints(pattern=r"^[\w-]{1,80}$")]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=140)]
DateText = Annotated[str, StringConstraints(pattern=r"^(?:\d{4}-\d{2}-\d{2})?$")]


class Project(BaseModel):
    id: Identifier
    title: Title
    description: str = Field(max_length=250)
    color: Literal["violet", "teal", "peach"]


class WorkspaceItem(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    id: Identifier
    kind: Literal["task", "link", "note"]
    title: Title
    content: str = Field(max_length=60_000)
    project_id: Identifier | Literal[""] = Field(alias="projectId")
    inbox: bool
    stage: Literal["To do", "In progress", "Done"]
    due: DateText
    completed_on: DateText | None = Field(default=None, alias='completedOn')
    repeat: Literal["daily", "weekly", "monthly"] | None = None
    note: dict | None = None
    favorite: bool | None = None
    read_later: bool | None = Field(default=None, alias='readLater')
    generated_from: Identifier | None = Field(default=None, alias="generatedFrom")

    @model_validator(mode="after")
    def check_due(self):
        if self.due:
            date.fromisoformat(self.due)
        elif self.repeat:
            raise ValueError("Recurring tasks need a due date")
        return self


class VaultEntry(BaseModel):
    id: Identifier
    title: Title
    detail: str = Field(max_length=20_000)
    date: DateText
    amount: int = Field(ge=0, le=100_000_000_000)
    category: str = Field(max_length=150)


class FocusEntry(BaseModel):
    date: date
    seconds: int = Field(ge=1, le=86_400)


class WorkspaceData(BaseModel):
    projects: list[Project] = Field(max_length=500)
    items: list[WorkspaceItem] = Field(max_length=5000)
    vault: dict[Literal["ideas", "opportunities", "ledger"], list[VaultEntry]] | None = None
    focus: list[FocusEntry] | None = Field(default=None, max_length=10_000)

    @model_validator(mode="after")
    def check_relationships(self):
        projects = {project.id for project in self.projects}
        if len(projects) != len(self.projects) or len({item.id for item in self.items}) != len(self.items):
            raise ValueError("Duplicate record ID")
        if any(item.project_id and item.project_id not in projects for item in self.items):
            raise ValueError("Unknown project")
        if self.vault and any(len(entries) > 5000 for entries in self.vault.values()):
            raise ValueError("Too many vault entries")
        return self


class WorkspaceSection(WorkspaceData):
    id: Identifier
    name: Title


class Workspace(WorkspaceData):
    sections: list[WorkspaceSection] | None = Field(default=None, max_length=30)

    @model_validator(mode="after")
    def unique_sections(self):
        if self.sections and len({section.id for section in self.sections}) != len(self.sections):
            raise ValueError("Duplicate workspace ID")
        return self


class WorkspaceWrite(BaseModel):
    revision: int = Field(ge=0)
    mutation_id: UUID
    data: Workspace


class WorkspaceRead(BaseModel):
    revision: int
    data: Workspace


class Credentials(BaseModel):
    email: Annotated[str, StringConstraints(strip_whitespace=True, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
    password: str = Field(min_length=10, max_length=128)


class Identity(BaseModel):
    id: str
    email: str
