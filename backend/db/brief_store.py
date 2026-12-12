"""SQLite persistence store for collaborative briefs, comments, and revisions."""

from contextlib import contextmanager
from datetime import datetime, timezone
import hashlib
import hmac
import json
from pathlib import Path
import secrets
import sqlite3
import threading
from typing import Iterator, Optional
from uuid import uuid4

from backend.models.schemas import (
    ApproveBriefRequest,
    BriefComment,
    BriefRevision,
    BriefRevisionsResponse,
    ClientQuestion,
    ConflictItem,
    CreateBriefRequest,
    CreateBriefResponse,
    CreateCommentRequest,
    Deliverable,
    RequestChangesRequest,
    SaveBriefRevisionRequest,
    SharedBrief,
)


class BriefStoreError(Exception):
    """Domain error raised for missing briefs or invalid share tokens."""

    def __init__(self, message: str, *, code: str, status_code: int) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


class SQLiteBriefStore:
    """Thread-safe SQLite store backing shared briefs, comments, and revision history."""

    def __init__(self, db_path: str) -> None:
        self.db_path = db_path
        self._lock = threading.Lock()
        self._memory_conn: Optional[sqlite3.Connection] = None
        if db_path == ":memory:":
            self._memory_conn = sqlite3.connect(":memory:", check_same_thread=False)
            self._memory_conn.row_factory = sqlite3.Row
            self._memory_conn.execute("PRAGMA foreign_keys = ON;")
        else:
            Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        with self._lock:
            if self._memory_conn is not None:
                try:
                    yield self._memory_conn
                    self._memory_conn.commit()
                except Exception:
                    self._memory_conn.rollback()
                    raise
                return

            conn = sqlite3.connect(self.db_path, timeout=10.0)
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys = ON;")
            conn.execute("PRAGMA journal_mode = WAL;")
            try:
                yield conn
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                conn.close()

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS briefs (
                    id TEXT PRIMARY KEY,
                    share_token_hash TEXT NOT NULL,
                    owner_name TEXT NOT NULL,
                    industry TEXT NOT NULL,
                    review_status TEXT NOT NULL,
                    title TEXT NOT NULL,
                    summary TEXT NOT NULL,
                    confirmed_text TEXT NOT NULL,
                    unclear_text TEXT NOT NULL,
                    missing_text TEXT NOT NULL,
                    original_request TEXT NOT NULL,
                    deliverables_json TEXT NOT NULL,
                    client_questions_json TEXT NOT NULL,
                    conflicts_json TEXT NOT NULL,
                    current_revision_number INTEGER NOT NULL DEFAULT 1,
                    approved_by TEXT,
                    approved_at TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS brief_comments (
                    id TEXT PRIMARY KEY,
                    brief_id TEXT NOT NULL REFERENCES briefs(id) ON DELETE CASCADE,
                    author_name TEXT NOT NULL,
                    author_role TEXT NOT NULL,
                    comment_type TEXT NOT NULL,
                    body TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_brief_comments_brief_id
                    ON brief_comments (brief_id, created_at);

                CREATE TABLE IF NOT EXISTS brief_revisions (
                    id TEXT PRIMARY KEY,
                    brief_id TEXT NOT NULL REFERENCES briefs(id) ON DELETE CASCADE,
                    revision_number INTEGER NOT NULL,
                    author_name TEXT NOT NULL,
                    change_summary TEXT NOT NULL,
                    review_status TEXT NOT NULL,
                    title TEXT NOT NULL,
                    summary TEXT NOT NULL,
                    confirmed_text TEXT NOT NULL,
                    unclear_text TEXT NOT NULL,
                    missing_text TEXT NOT NULL,
                    deliverables_json TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_brief_revisions_brief_id
                    ON brief_revisions (brief_id, revision_number);
                """
            )

    def _require_brief_row(
        self,
        conn: sqlite3.Connection,
        brief_id: str,
        token: Optional[str],
    ) -> sqlite3.Row:
        row = conn.execute(
            "SELECT * FROM briefs WHERE id = ?",
            (brief_id,),
        ).fetchone()
        if row is None:
            raise BriefStoreError(
                "Shared brief not found.",
                code="BRIEF_NOT_FOUND",
                status_code=404,
            )

        if not isinstance(token, str) or not token.strip():
            raise BriefStoreError(
                "A valid share token is required to access this brief.",
                code="SHARE_TOKEN_REQUIRED",
                status_code=401,
            )

        provided_hash = _hash_token(token.strip())
        if not hmac.compare_digest(provided_hash, row["share_token_hash"]):
            raise BriefStoreError(
                "Invalid share token for this brief.",
                code="INVALID_SHARE_TOKEN",
                status_code=403,
            )

        return row

    def _load_comments(
        self, conn: sqlite3.Connection, brief_id: str
    ) -> list[BriefComment]:
        rows = conn.execute(
            """
            SELECT id, brief_id, author_name, author_role, comment_type, body, created_at
            FROM brief_comments
            WHERE brief_id = ?
            ORDER BY created_at ASC, rowid ASC
            """,
            (brief_id,),
        ).fetchall()
        return [
            BriefComment(
                id=row["id"],
                briefId=row["brief_id"],
                authorName=row["author_name"],
                authorRole=row["author_role"],
                commentType=row["comment_type"],
                body=row["body"],
                createdAt=row["created_at"],
            )
            for row in rows
        ]

    def _load_revisions(
        self, conn: sqlite3.Connection, brief_id: str
    ) -> list[BriefRevision]:
        rows = conn.execute(
            """
            SELECT id, brief_id, revision_number, author_name, change_summary,
                   review_status, title, summary, confirmed_text, unclear_text,
                   missing_text, deliverables_json, created_at
            FROM brief_revisions
            WHERE brief_id = ?
            ORDER BY revision_number DESC, rowid DESC
            """,
            (brief_id,),
        ).fetchall()
        return [
            BriefRevision(
                id=row["id"],
                briefId=row["brief_id"],
                revisionNumber=row["revision_number"],
                authorName=row["author_name"],
                changeSummary=row["change_summary"],
                reviewStatus=row["review_status"],
                title=row["title"],
                summary=row["summary"],
                confirmedText=row["confirmed_text"],
                unclearText=row["unclear_text"],
                missingText=row["missing_text"],
                deliverables=[
                    Deliverable.model_validate(item)
                    for item in json.loads(row["deliverables_json"])
                ],
                createdAt=row["created_at"],
            )
            for row in rows
        ]

    def _assemble_brief(
        self, conn: sqlite3.Connection, row: sqlite3.Row
    ) -> SharedBrief:
        brief_id = row["id"]
        return SharedBrief(
            id=brief_id,
            industry=row["industry"],
            ownerName=row["owner_name"],
            reviewStatus=row["review_status"],
            title=row["title"],
            summary=row["summary"],
            confirmedText=row["confirmed_text"],
            unclearText=row["unclear_text"],
            missingText=row["missing_text"],
            originalRequest=row["original_request"],
            deliverables=[
                Deliverable.model_validate(item)
                for item in json.loads(row["deliverables_json"])
            ],
            clientQuestions=[
                ClientQuestion.model_validate(item)
                for item in json.loads(row["client_questions_json"])
            ],
            conflicts=[
                ConflictItem.model_validate(item)
                for item in json.loads(row["conflicts_json"])
            ],
            currentRevisionNumber=row["current_revision_number"],
            approvedBy=row["approved_by"],
            approvedAt=row["approved_at"],
            createdAt=row["created_at"],
            updatedAt=row["updated_at"],
            comments=self._load_comments(conn, brief_id),
            revisions=self._load_revisions(conn, brief_id),
        )

    def create_brief(self, payload: CreateBriefRequest) -> CreateBriefResponse:
        now = _utc_now_iso()
        brief_id = f"brief_{uuid4().hex[:12]}"
        share_token = secrets.token_urlsafe(24)
        token_hash = _hash_token(share_token)
        revision_id = f"rev_{uuid4().hex[:10]}"

        deliverables_json = json.dumps(
            [item.model_dump() for item in payload.deliverables]
        )
        questions_json = json.dumps(
            [item.model_dump() for item in payload.clientQuestions]
        )
        conflicts_json = json.dumps(
            [item.model_dump() for item in payload.conflicts]
        )

        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO briefs (
                    id, share_token_hash, owner_name, industry, review_status,
                    title, summary, confirmed_text, unclear_text, missing_text,
                    original_request, deliverables_json, client_questions_json,
                    conflicts_json, current_revision_number, approved_by, approved_at,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    brief_id,
                    token_hash,
                    payload.ownerName,
                    payload.industry,
                    payload.reviewStatus,
                    payload.title,
                    payload.summary,
                    payload.confirmedText,
                    payload.unclearText,
                    payload.missingText,
                    payload.originalRequest,
                    deliverables_json,
                    questions_json,
                    conflicts_json,
                    1,
                    None,
                    None,
                    now,
                    now,
                ),
            )

            conn.execute(
                """
                INSERT INTO brief_revisions (
                    id, brief_id, revision_number, author_name, change_summary,
                    review_status, title, summary, confirmed_text, unclear_text,
                    missing_text, deliverables_json, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    revision_id,
                    brief_id,
                    1,
                    payload.ownerName,
                    "Initial shared brief created",
                    payload.reviewStatus,
                    payload.title,
                    payload.summary,
                    payload.confirmedText,
                    payload.unclearText,
                    payload.missingText,
                    deliverables_json,
                    now,
                ),
            )

            row = conn.execute(
                "SELECT * FROM briefs WHERE id = ?",
                (brief_id,),
            ).fetchone()
            brief = self._assemble_brief(conn, row)

        return CreateBriefResponse(
            brief=brief,
            shareToken=share_token,
            sharePath=f"/?briefId={brief_id}&token={share_token}",
        )

    def get_brief(self, brief_id: str, token: Optional[str]) -> SharedBrief:
        with self._connect() as conn:
            row = self._require_brief_row(conn, brief_id, token)
            return self._assemble_brief(conn, row)

    def add_comment(
        self,
        brief_id: str,
        token: Optional[str],
        payload: CreateCommentRequest,
    ) -> SharedBrief:
        now = _utc_now_iso()
        comment_id = f"cmt_{uuid4().hex[:10]}"

        with self._connect() as conn:
            self._require_brief_row(conn, brief_id, token)
            conn.execute(
                """
                INSERT INTO brief_comments (
                    id, brief_id, author_name, author_role, comment_type, body, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    comment_id,
                    brief_id,
                    payload.authorName,
                    payload.authorRole,
                    "comment",
                    payload.body,
                    now,
                ),
            )
            conn.execute(
                "UPDATE briefs SET updated_at = ? WHERE id = ?",
                (now, brief_id),
            )
            row = conn.execute(
                "SELECT * FROM briefs WHERE id = ?",
                (brief_id,),
            ).fetchone()
            return self._assemble_brief(conn, row)

    def request_changes(
        self,
        brief_id: str,
        token: Optional[str],
        payload: RequestChangesRequest,
    ) -> SharedBrief:
        now = _utc_now_iso()
        comment_id = f"cmt_{uuid4().hex[:10]}"

        with self._connect() as conn:
            self._require_brief_row(conn, brief_id, token)
            conn.execute(
                """
                INSERT INTO brief_comments (
                    id, brief_id, author_name, author_role, comment_type, body, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    comment_id,
                    brief_id,
                    payload.authorName,
                    payload.authorRole,
                    "change_request",
                    payload.reason,
                    now,
                ),
            )
            conn.execute(
                """
                UPDATE briefs
                SET review_status = 'Changes Requested',
                    approved_by = NULL,
                    approved_at = NULL,
                    updated_at = ?
                WHERE id = ?
                """,
                (now, brief_id),
            )
            row = conn.execute(
                "SELECT * FROM briefs WHERE id = ?",
                (brief_id,),
            ).fetchone()
            return self._assemble_brief(conn, row)

    def approve_brief(
        self,
        brief_id: str,
        token: Optional[str],
        payload: ApproveBriefRequest,
    ) -> SharedBrief:
        now = _utc_now_iso()
        comment_id = f"cmt_{uuid4().hex[:10]}"
        approval_body = payload.note or "Approved the current project brief."

        with self._connect() as conn:
            self._require_brief_row(conn, brief_id, token)
            conn.execute(
                """
                INSERT INTO brief_comments (
                    id, brief_id, author_name, author_role, comment_type, body, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    comment_id,
                    brief_id,
                    payload.authorName,
                    payload.authorRole,
                    "approval",
                    approval_body,
                    now,
                ),
            )
            conn.execute(
                """
                UPDATE briefs
                SET review_status = 'Approved',
                    approved_by = ?,
                    approved_at = ?,
                    updated_at = ?
                WHERE id = ?
                """,
                (payload.authorName, now, now, brief_id),
            )
            row = conn.execute(
                "SELECT * FROM briefs WHERE id = ?",
                (brief_id,),
            ).fetchone()
            return self._assemble_brief(conn, row)

    def save_revision(
        self,
        brief_id: str,
        token: Optional[str],
        payload: SaveBriefRevisionRequest,
    ) -> SharedBrief:
        now = _utc_now_iso()
        revision_id = f"rev_{uuid4().hex[:10]}"
        deliverables_json = json.dumps(
            [item.model_dump() for item in payload.deliverables]
        )

        with self._connect() as conn:
            existing = self._require_brief_row(conn, brief_id, token)
            next_revision = int(existing["current_revision_number"]) + 1
            next_status = (
                "Draft" if existing["review_status"] == "Draft" else "In Review"
            )

            conn.execute(
                """
                UPDATE briefs
                SET title = ?,
                    summary = ?,
                    confirmed_text = ?,
                    unclear_text = ?,
                    missing_text = ?,
                    deliverables_json = ?,
                    current_revision_number = ?,
                    review_status = ?,
                    approved_by = NULL,
                    approved_at = NULL,
                    updated_at = ?
                WHERE id = ?
                """,
                (
                    payload.title,
                    payload.summary,
                    payload.confirmedText,
                    payload.unclearText,
                    payload.missingText,
                    deliverables_json,
                    next_revision,
                    next_status,
                    now,
                    brief_id,
                ),
            )

            conn.execute(
                """
                INSERT INTO brief_revisions (
                    id, brief_id, revision_number, author_name, change_summary,
                    review_status, title, summary, confirmed_text, unclear_text,
                    missing_text, deliverables_json, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    revision_id,
                    brief_id,
                    next_revision,
                    payload.authorName,
                    payload.changeSummary,
                    next_status,
                    payload.title,
                    payload.summary,
                    payload.confirmedText,
                    payload.unclearText,
                    payload.missingText,
                    deliverables_json,
                    now,
                ),
            )

            row = conn.execute(
                "SELECT * FROM briefs WHERE id = ?",
                (brief_id,),
            ).fetchone()
            return self._assemble_brief(conn, row)

    def get_revisions(
        self, brief_id: str, token: Optional[str]
    ) -> BriefRevisionsResponse:
        with self._connect() as conn:
            row = self._require_brief_row(conn, brief_id, token)
            revisions = self._load_revisions(conn, brief_id)
            return BriefRevisionsResponse(
                briefId=brief_id,
                currentRevisionNumber=row["current_revision_number"],
                revisions=revisions,
            )
