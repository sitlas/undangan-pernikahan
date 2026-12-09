#!/usr/bin/env bash
# Sekali jalan di Google Cloud Shell: mengizinkan GitHub Actions dari repo Anda
# men-deploy ke Firebase TANPA kunci rahasia (Workload Identity Federation).
#
#   bash scripts/setup-github-deploy.sh USERNAME_GITHUB/undangan-pernikahan
#
set -euo pipefail

REPO="${1:?Pakai: bash scripts/setup-github-deploy.sh USERNAME_GITHUB/NAMA_REPO}"
PROJECT_ID="undangan-pernikahan-9dd88"
SA_NAME="github-deploy"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"

echo "==> Mengaktifkan API yang dibutuhkan"
gcloud services enable \
  iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  cloudresourcemanager.googleapis.com serviceusage.googleapis.com \
  firebase.googleapis.com firebasehosting.googleapis.com firebaserules.googleapis.com \
  --project "$PROJECT_ID"

echo "==> Membuat service account ${SA_EMAIL}"
gcloud iam service-accounts describe "$SA_EMAIL" --project "$PROJECT_ID" >/dev/null 2>&1 || \
  gcloud iam service-accounts create "$SA_NAME" --display-name="GitHub Actions deploy" --project "$PROJECT_ID"

echo "==> Memberi izin deploy hosting & aturan Firestore"
for role in roles/firebasehosting.admin roles/firebaserules.admin roles/firebase.viewer \
            roles/serviceusage.serviceUsageConsumer roles/serviceusage.serviceUsageViewer; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:${SA_EMAIL}" --role="$role" --condition=None --quiet >/dev/null
done

echo "==> Membuat identity pool untuk GitHub"
gcloud iam workload-identity-pools describe github --location=global --project "$PROJECT_ID" >/dev/null 2>&1 || \
  gcloud iam workload-identity-pools create github --location=global --display-name="GitHub" --project "$PROJECT_ID"

gcloud iam workload-identity-pools providers describe github --location=global \
  --workload-identity-pool=github --project "$PROJECT_ID" >/dev/null 2>&1 || \
  gcloud iam workload-identity-pools providers create-oidc github --location=global \
    --workload-identity-pool=github --display-name="GitHub Actions" \
    --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
    --attribute-condition="assertion.repository=='${REPO}'" \
    --project "$PROJECT_ID"

echo "==> Hanya repo ${REPO} yang boleh memakai service account ini"
gcloud iam service-accounts add-iam-policy-binding "$SA_EMAIL" --project "$PROJECT_ID" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github/attribute.repository/${REPO}" \
  --quiet >/dev/null

echo
echo "Selesai. Setiap push ke branch main di ${REPO} akan men-deploy undangan otomatis."
