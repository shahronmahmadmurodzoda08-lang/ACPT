"""Add tender records and explainable analysis results."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0003_tenders"
down_revision = "0002_workflow_auth"
branch_labels = None
depends_on = None

def upgrade():
    op.create_table(
        "tenders",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("external_id", sa.String(80), nullable=False, unique=True),
        sa.Column("title", sa.String(240), nullable=False),
        sa.Column("procuring_entity", sa.String(180), nullable=False),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("deadline_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("estimated_value", sa.Numeric(16, 2), nullable=True),
        sa.Column("currency", sa.String(3), nullable=False, server_default="TJS"),
        sa.Column("source_url", sa.String(1000), nullable=False),
        sa.Column("requirements_text", sa.Text(), nullable=False, server_default=""),
        sa.Column("bidder_count", sa.Integer(), nullable=True),
        sa.Column("winner_company_name", sa.String(180), nullable=True),
        sa.Column("risk_score", sa.Integer(), nullable=True),
        sa.Column("risk_level", sa.String(10), nullable=True),
        sa.Column("analysis", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("analyzed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_tenders_external_id", "tenders", ["external_id"])
    op.create_index("ix_tenders_procuring_entity", "tenders", ["procuring_entity"])
    op.create_index("ix_tenders_risk_level", "tenders", ["risk_level"])

def downgrade():
    op.drop_index("ix_tenders_risk_level", table_name="tenders")
    op.drop_index("ix_tenders_procuring_entity", table_name="tenders")
    op.drop_index("ix_tenders_external_id", table_name="tenders")
    op.drop_table("tenders")
