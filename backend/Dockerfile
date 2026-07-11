FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY requirements.txt constraints.txt ./
RUN pip install --upgrade pip && pip install --only-binary=:all: -r requirements.txt -c constraints.txt

COPY . .

CMD ["sh", "-c", "alembic upgrade head && if [ \"$SEED_DB\" = \"true\" ]; then python -m app.seed.seed; fi && uvicorn app.main:app --host 0.0.0.0 --port $PORT"]
