"""models.py 로 Supabase(PostgreSQL) 테이블 생성 SQL 을 만든다.

python -m scripts.gen_schema
"""

from pathlib import Path

from sqlalchemy.dialects import postgresql
from sqlalchemy.schema import CreateIndex, CreateTable

from app import models  # noqa: F401
from app.database import Base

SCHEMA_PATH = Path(__file__).resolve().parent.parent / "db" / "schema.sql"

HEADER = """-- scripts/gen_schema.py 로 생성한 파일. 직접 수정하지 말고 app/models.py 를 고친 뒤 다시 생성한다.
-- 백엔드는 DATABASE_URL 로만 접근하므로, RLS 를 켜서 anon 키로 테이블을 직접 읽지 못하게 한다.
"""


def main() -> None:
    dialect = postgresql.dialect()
    tables = Base.metadata.sorted_tables
    statements = []
    for table in tables:
        statements.append(CreateTable(table, if_not_exists=True).compile(dialect=dialect))
        statements += [CreateIndex(index, if_not_exists=True).compile(dialect=dialect) for index in table.indexes]
    ddl = [f"{str(statement).strip()};\n" for statement in statements]
    rls = [f"alter table {table.name} enable row level security;\n" for table in tables]
    SCHEMA_PATH.write_text("\n".join([HEADER, *ddl, *rls]), encoding="utf-8")
    print(f"저장: {SCHEMA_PATH}")


if __name__ == "__main__":
    main()
