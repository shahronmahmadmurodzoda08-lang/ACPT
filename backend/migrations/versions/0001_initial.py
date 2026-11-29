"""Create initial ACPT risk indicator table."""
from alembic import op
import sqlalchemy as sa
revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None

def upgrade():
    op.create_table(
        "risk_indicators",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("category", sa.String(80), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("source_reference", sa.String(300), nullable=False),
        sa.Column("risk_level", sa.String(10), nullable=False),
        sa.Column("status", sa.String(20), nullable=False, server_default="pending"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_risk_indicators_title", "risk_indicators", ["title"])
    op.create_index("ix_risk_indicators_category", "risk_indicators", ["category"])
    op.create_index("ix_risk_indicators_risk_level", "risk_indicators", ["risk_level"])

def downgrade():
    op.drop_index("ix_risk_indicators_risk_level", table_name="risk_indicators")
    op.drop_index("ix_risk_indicators_category", table_name="risk_indicators")
    op.drop_index("ix_risk_indicators_title", table_name="risk_indicators")
    op.drop_table("risk_indicators")
