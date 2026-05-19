from fastapi import APIRouter, HTTPException

from app.schemas import LeadIngest, LeadResponse
from app.services.chroma_service import chroma_service
from app.services.seed_service import seed_leads

router = APIRouter(prefix="/api/ingest", tags=["ingest"])


@router.post("/lead", response_model=LeadResponse)
def ingest_lead(lead: LeadIngest) -> LeadResponse:
    if not chroma_service.is_connected:
        raise HTTPException(status_code=503, detail="ChromaDB unavailable")
    record_id = chroma_service.add_lead(
        name=lead.name,
        email=lead.email,
        company=lead.company,
        notes=lead.notes,
        metadata=lead.metadata,
    )
    return LeadResponse(
        record_id=record_id,
        message=f"Lead {record_id} ingested successfully",
    )


@router.post("/seed", response_model=dict)
def bulk_seed(count: int = 1000) -> dict:
    if not chroma_service.is_connected:
        raise HTTPException(status_code=503, detail="ChromaDB unavailable")
    if count < 1 or count > 5000:
        raise HTTPException(status_code=400, detail="Count must be between 1 and 5000")
    inserted = seed_leads(count)
    return {"inserted": inserted, "message": f"Seeded {inserted} leads into ChromaDB"}
