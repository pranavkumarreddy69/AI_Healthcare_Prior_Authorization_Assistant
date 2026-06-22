from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.routes import router

app = FastAPI(
    title="AI Medical Document Summarization Service",
    description="Python FastAPI service leveraging pdfplumber and Gemini API to summarize prior authorization documents",
    version="1.0.0"
)

# CORS configurations
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Attach API routes
app.include_router(router)

# Global exception handlers
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"error": "Internal Server Error", "message": str(exc)},
    )

@app.get("/")
def read_root():
    return {"message": "AI Healthcare Prior Authorization Summarizer Service is online"}
