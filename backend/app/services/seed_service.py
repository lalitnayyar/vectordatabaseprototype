import random
from typing import Any

from faker import Faker

from app.services.chroma_service import chroma_service

fake = Faker()
INDUSTRIES = [
    "SaaS",
    "FinTech",
    "HealthTech",
    "E-commerce",
    "Cybersecurity",
    "AI/ML",
    "EdTech",
    "Logistics",
]
STAGES = ["prospect", "qualified", "negotiation", "closed_won", "closed_lost"]


def generate_lead() -> dict[str, Any]:
    company = fake.company()
    return {
        "name": fake.name(),
        "email": fake.company_email(),
        "company": company,
        "notes": fake.paragraph(nb_sentences=2),
        "metadata": {
            "industry": random.choice(INDUSTRIES),
            "stage": random.choice(STAGES),
            "deal_value": random.randint(5000, 500000),
            "region": fake.country_code(),
            "last_contact": fake.date_this_year().isoformat(),
        },
    }


def seed_leads(count: int = 1000) -> int:
    leads = [generate_lead() for _ in range(count)]
    return chroma_service.bulk_add(leads)
