# SupplyShield AI - Backend Main Application

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .db import database
from .api import api_router

app = FastAPI(
    title="SupplyShield AI API",
    description="AI-Powered Supply Chain Risk Prediction and Intelligent Inventory Management System",
    version="1.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API router
app.include_router(api_router, prefix="/api")


@app.on_event("startup")
async def startup():
    await database.connect()


@app.on_event("shutdown")
async def shutdown():
    await database.disconnect()