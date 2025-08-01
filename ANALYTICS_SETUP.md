# DALScooter Analytics Pipeline - Complete Manual Setup Guide

This guide provides a detailed step-by-step manual setup for the DALScooter analytics pipeline with verification steps at each stage.

## 🏗️ Architecture Overview

```
DynamoDB → Lambda (every 10 min) → S3 CSV → GCS (every 1 hour) → BigQuery → Looker Studio → Frontend
```

## 📋 Prerequisites Checklist

Before starting, ensure you have:

- [ ] AWS CLI configured with appropriate permissions
- [ ] Google Cloud CLI configured (`gcloud auth login`)
- [ ] Terraform installed
- [ ] Access to both AWS and GCP consoles
- [ ] Your GCP project ID ready
- [ ] Your AWS region and GCP region determined

## 🚀 Phase 1: Deploy Infrastructure with Terraform

### Step 1.1: Prepare Terraform Configuration

**Action**: Navigate to the IAC directory and initialize Terraform
```bash
cd iac
terraform init
```

**Verification**: 
```bash
# Should show "Terraform has been successfully initialized!"
terraform version
# Should show Terraform version
```

### Step 1.2: Review and Deploy Infrastructure

**Action**: Plan and apply Terraform
```bash
terraform plan
# Review the plan - should show resources to be created
terraform apply
# Type 'yes' when prompted
```

**Verification**: Check that all resources were created successfully
```bash
# Check S3 bucket
aws s3 ls | grep dalscooter-analytics

# Check Lambda function
aws lambda list-functions --query 'Functions[?contains(FunctionName, `AnalyticsExport`)].FunctionName'

# Check CloudWatch rule
aws events list-rules --name-prefix "analytics-export-schedule"

# Check BigQuery dataset (replace with your project ID)
bq ls | grep dalscooter_analytics

# Check BigQuery tables
bq ls dalscooter_analytics_{suffix}
```

**Expected Output**:
- S3 bucket: `dalscooter-analytics-{suffix}`
- Lambda: `DALScooter-AnalyticsExport-{suffix}`
- CloudWatch rule: `analytics-export-schedule-{suffix}`
- BigQuery dataset: `dalscooter_analytics_{suffix}`
- BigQuery tables: `users`, `bikes`, `bookings`

### Step 1.3: Verify Lambda Function

**Action**: Test the Lambda function manually
```bash
# Get Lambda function name
LAMBDA_NAME=$(aws lambda list-functions --query 'Functions[?contains(FunctionName, `AnalyticsExport`)].FunctionName' --output text)

# Invoke Lambda manually
aws lambda invoke --function-name $LAMBDA_NAME --payload '{}' response.json

# Check response
cat response.json
```

**Verification**: 
```bash
# Check CloudWatch logs
aws logs describe-log-groups --log-group-name-prefix "/aws/lambda/DALScooter-AnalyticsExport"

# Get recent logs
aws logs filter-log-events --log-group-name "/aws/lambda/$LAMBDA_NAME" --start-time $(date -d '10 minutes ago' +%s)000
```

**Expected Result**: Lambda should execute successfully and create CSV files in S3.

### Step 1.4: Verify S3 Data Export

**Action**: Check if CSV files are being created in S3
```bash
# List files in S3 bucket
aws s3 ls s3://dalscooter-analytics-{suffix}/ --recursive

# Check specific folders
aws s3 ls s3://dalscooter-analytics-{suffix}/users/
aws s3 ls s3://dalscooter-analytics-{suffix}/bikes/
aws s3 ls s3://dalscooter-analytics-{suffix}/bookings/
```

**Verification**: 
```bash
# Download and examine a CSV file
aws s3 cp s3://dalscooter-analytics-{suffix}/users/users_*.csv ./temp_users.csv
head -5 ./temp_users.csv
tail -5 ./temp_users.csv
```

**Expected Result**: 
- CSV files should exist in each folder
- Files should have headers and data
- File names should include timestamps

## 🔄 Phase 2: Set Up S3 to GCS Data Transfer

### Step 2.1: Create AWS IAM User for Transfer Service

**Action**: Create dedicated IAM user for GCS Transfer Service
```bash
# Create IAM user
aws iam create-user --user-name gcs-transfer-service

# Create access keys
aws iam create-access-key --user-name gcs-transfer-service
```

**Verification**: 
```bash
# Verify user exists
aws iam get-user --user-name gcs-transfer-service

# List access keys
aws iam list-access-keys --user-name gcs-transfer-service
```

**Expected Result**: User created with access key ID and secret access key.

### Step 2.2: Create S3 Read Policy

**Action**: Create and attach S3 read policy
```bash
# Create policy document
cat > s3-read-policy.json << EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::dalscooter-analytics-{suffix}",
        "arn:aws:s3:::dalscooter-analytics-{suffix}/*"
      ]
    }
  ]
}
EOF

# Attach policy
aws iam put-user-policy --user-name gcs-transfer-service --policy-name S3ReadAccess --policy-document file://s3-read-policy.json
```

**Verification**: 
```bash
# Verify policy attached
aws iam get-user-policy --user-name gcs-transfer-service --policy-name S3ReadAccess
```

**Expected Result**: Policy should be attached to the user.

### Step 2.3: Configure Google Cloud Storage Transfer Service

**Action**: Set up GCS Transfer Service in Google Cloud Console

1. **Go to GCS Transfer Service Console**
   - Navigate to: https://console.cloud.google.com/storage/transfer
   - Ensure you're in the correct GCP project

2. **Create Transfer Job**
   - Click "Create Transfer Job"
   - **Job Name**: `dalscooter-analytics-transfer`

3. **Configure Source (AWS S3)**
   - **Source type**: AWS S3
   - **Source bucket**: `dalscooter-analytics-{suffix}`
   - **AWS access key ID**: [Enter your AWS access key from Step 2.1]
   - **AWS secret access key**: [Enter your AWS secret key from Step 2.1]
   - **Region**: [Your S3 bucket region, e.g., us-east-1]

4. **Configure Destination (GCS)**
   - **Destination bucket**: `dalscooter-analytics-{suffix}`
   - **Storage class**: Standard
   - **Location**: [Your GCS bucket location]

5. **Configure Transfer Options**
   - **Transfer mode**: Overwrite destination files
   - **Delete source objects**: No (keep S3 files)
   - **Preserve metadata**: Yes

6. **Configure Object Conditions**
   - **Include objects**: `*.csv` (this will transfer ALL CSV files from ALL folders)
   - **Exclude objects**: Leave empty
   - **Minimum file age**: 0 seconds
   - **Maximum file age**: Leave empty

7. **Configure Schedule**
   - **Schedule type**: Recurring
   - **Frequency**: Every 1 hour (minimum allowed by GCS Transfer Service)
   - **Start time**: [Current time]
   - **End time**: Leave empty (run indefinitely)

8. **Review and Create**
   - Review all settings
   - Click "Create" to start the transfer job

**Verification**: 
```bash
# Check GCS bucket contents
gsutil ls gs://dalscooter-analytics-{suffix}/

# Check specific folders
gsutil ls gs://dalscooter-analytics-{suffix}/users/
gsutil ls gs://dalscooter-analytics-{suffix}/bikes/
gsutil ls gs://dalscooter-analytics-{suffix}/bookings/
```

**Expected Result**: 
- Transfer job should be created and running
- After 1 hour, CSV files should appear in GCS bucket
- File structure should match S3 bucket

### Step 2.4: Test Manual Transfer (Optional)

**Action**: Test manual transfer to verify connectivity
```bash
# Test manual transfer of one file
aws s3 cp s3://dalscooter-analytics-{suffix}/users/users_*.csv - | gsutil cp - gs://dalscooter-analytics-{suffix}/test_transfer.csv

# Verify file transferred
gsutil ls gs://dalscooter-analytics-{suffix}/test_transfer.csv
```

**Verification**: 
```bash
# Compare file contents
aws s3 cp s3://dalscooter-analytics-{suffix}/users/users_*.csv ./s3_file.csv
gsutil cp gs://dalscooter-analytics-{suffix}/test_transfer.csv ./gcs_file.csv
diff s3_file.csv gcs_file.csv
```

**Expected Result**: Files should be identical.

## 📊 Phase 3: Set Up BigQuery Data Loading

### Step 3.1: Verify BigQuery Tables Exist

**Action**: Check that BigQuery tables were created by Terraform
```bash
# List datasets
bq ls

# List tables in your dataset
bq ls dalscooter_analytics_{suffix}

# Check table schemas
bq show dalscooter_analytics_{suffix}.users
bq show dalscooter_analytics_{suffix}.bikes
bq show dalscooter_analytics_{suffix}.bookings
```

**Verification**: 
```bash
# Check row counts (should be 0 initially)
bq query --use_legacy_sql=false "SELECT 'users' as table_name, COUNT(*) as count FROM \`your-project.dalscooter_analytics_{suffix}.users\` UNION ALL SELECT 'bikes', COUNT(*) FROM \`your-project.dalscooter_analytics_{suffix}.bikes\` UNION ALL SELECT 'bookings', COUNT(*) FROM \`your-project.dalscooter_analytics_{suffix}.bookings\`"
```

**Expected Result**: 
- Dataset: `dalscooter_analytics_{suffix}`
- Tables: `users`, `bikes`, `bookings`
- Initial row counts: 0 (no data loaded yet)

### Step 3.2: Test Manual Data Loading

**Action**: Manually load data from GCS to BigQuery to test the process
```bash
# Load users data manually
bq load \
  --source_format=CSV \
  --skip_leading_rows=1 \
  --autodetect \
  dalscooter_analytics_{suffix}.users_test \
  gs://dalscooter-analytics-{suffix}/users/*.csv

# Load bikes data manually
bq load \
  --source_format=CSV \
  --skip_leading_rows=1 \
  --autodetect \
  dalscooter_analytics_{suffix}.bikes_test \
  gs://dalscooter-analytics-{suffix}/bikes/*.csv

# Load bookings data manually
bq load \
  --source_format=CSV \
  --skip_leading_rows=1 \
  --autodetect \
  dalscooter_analytics_{suffix}.bookings_test \
  gs://dalscooter-analytics-{suffix}/bookings/*.csv
```

**Verification**: 
```bash
# Check if test tables have data
bq query --use_legacy_sql=false "SELECT 'users_test' as table_name, COUNT(*) as count FROM \`your-project.dalscooter_analytics_{suffix}.users_test\` UNION ALL SELECT 'bikes_test', COUNT(*) FROM \`your-project.dalscooter_analytics_{suffix}.bikes_test\` UNION ALL SELECT 'bookings_test', COUNT(*) FROM \`your-project.dalscooter_analytics_{suffix}.bookings_test\`"

# Check sample data
bq query --use_legacy_sql=false "SELECT * FROM \`your-project.dalscooter_analytics_{suffix}.users_test\` LIMIT 3"
```

**Expected Result**: 
- Load jobs should complete successfully
- Test tables should contain data
- Data types should be correctly inferred

### Step 3.3: Create BigQuery Scheduled Queries

**Action**: Set up automated data loading via scheduled queries

1. **Go to BigQuery Console**
   - Navigate to: https://console.cloud.google.com/bigquery
   - Ensure you're in the correct GCP project

2. **Create Scheduled Query for Users**
   - Go to "Scheduled queries" in the left menu
   - Click "Create scheduled query"
   - **Query name**: `users_latest_update`
   - **Schedule**: Every 1 hour (to match GCS transfer frequency)
   - **Query**:
   ```sql
   CREATE OR REPLACE TABLE `your-project.dalscooter_analytics_{suffix}.users_latest` AS
   SELECT * FROM `your-project.dalscooter_analytics_{suffix}.users`
   WHERE created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 2 HOUR)
   ```

3. **Create Scheduled Query for Bikes**
   - **Query name**: `bikes_latest_update`
   - **Schedule**: Every 1 hour
   - **Query**:
   ```sql
   CREATE OR REPLACE TABLE `your-project.dalscooter_analytics_{suffix}.bikes_latest` AS
   SELECT * FROM `your-project.dalscooter_analytics_{suffix}.bikes`
   WHERE createdAt >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 2 HOUR)
   ```

4. **Create Scheduled Query for Bookings**
   - **Query name**: `bookings_latest_update`
   - **Schedule**: Every 1 hour
   - **Query**:
   ```sql
   CREATE OR REPLACE TABLE `your-project.dalscooter_analytics_{suffix}.bookings_latest` AS
   SELECT * FROM `your-project.dalscooter_analytics_{suffix}.bookings`
   WHERE createdAt >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 2 HOUR)
   ```

5. **Enable Scheduled Queries**
   - Make sure "Enable scheduled queries" is checked
   - Set the destination dataset
   - Click "Schedule query"

**Verification**: 
```bash
# List scheduled queries
bq ls --scheduled_queries

# Check scheduled query details
bq show --scheduled_query=your-project:us-central1.users_latest_update
```

**Expected Result**: 
- Three scheduled queries created: `users_latest_update`, `bikes_latest_update`, `bookings_latest_update`
- All queries should be enabled and scheduled for every 1 hour

### Step 3.4: Test Scheduled Queries Manually

**Action**: Run scheduled queries manually to test
```bash
# Test users query manually
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE \`your-project.dalscooter_analytics_{suffix}.users_latest_test\` AS
SELECT * FROM \`your-project.dalscooter_analytics_{suffix}.users\`
WHERE created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 2 HOUR)
"

# Test bikes query manually
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE \`your-project.dalscooter_analytics_{suffix}.bikes_latest_test\` AS
SELECT * FROM \`your-project.dalscooter_analytics_{suffix}.bikes\`
WHERE createdAt >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 2 HOUR)
"

# Test bookings query manually
bq query --use_legacy_sql=false "
CREATE OR REPLACE TABLE \`your-project.dalscooter_analytics_{suffix}.bookings_latest_test\` AS
SELECT * FROM \`your-project.dalscooter_analytics_{suffix}.bookings\`
WHERE createdAt >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 2 HOUR)
"
```

**Verification**: 
```bash
# Check if latest tables have data
bq query --use_legacy_sql=false "SELECT 'users_latest_test' as table_name, COUNT(*) as count FROM \`your-project.dalscooter_analytics_{suffix}.users_latest_test\` UNION ALL SELECT 'bikes_latest_test', COUNT(*) FROM \`your-project.dalscooter_analytics_{suffix}.bikes_latest_test\` UNION ALL SELECT 'bookings_latest_test', COUNT(*) FROM \`your-project.dalscooter_analytics_{suffix}.bookings_latest_test\`"
```

**Expected Result**: 
- Queries should execute successfully
- Latest tables should contain filtered data
- Row counts should match expected data

## 📈 Phase 4: Create Looker Studio Dashboard

### Step 4.1: Access Looker Studio

**Action**: Set up Looker Studio dashboard
1. **Go to Looker Studio**
   - Navigate to: https://lookerstudio.google.com/
   - Sign in with your Google account

2. **Create New Report**
   - Click "Create" → "Report"
   - Choose "BigQuery" as data source

**Verification**: 
- Should be able to access Looker Studio
- Should be able to create a new report
- BigQuery should be available as a data source

### Step 4.2: Connect to BigQuery

**Action**: Add BigQuery data sources
1. **Add BigQuery Data Source**
   - Select your GCP project
   - Choose dataset: `dalscooter_analytics_{suffix}`
   - Select table: `users_latest`

2. **Add Additional Data Sources**
   - Click "Add data" → "BigQuery"
   - Add `bikes_latest` table
   - Add `bookings_latest` table
   - Create joins between tables using `user_id` and `bikeId`

**Verification**: 
- All three tables should be connected
- Data should be visible in the data panel
- Joins should be configured correctly

### Step 4.3: Create Comprehensive Visualizations

**Action**: Create the following comprehensive analytics charts

#### 1. **Key Performance Indicators (KPIs)**
- **Total Users**
  - **Chart type**: Scorecard
  - **Data source**: `users_latest`
  - **Metric**: `COUNT(user_id)`
  - **Title**: "Total Users"
  - **Subtitle**: "All registered users"

- **Total Revenue**
  - **Chart type**: Scorecard
  - **Data source**: `bookings_latest`
  - **Metric**: `SUM(totalCost)`
  - **Title**: "Total Revenue ($)"
  - **Subtitle**: "Lifetime revenue"

- **Active Bookings**
  - **Chart type**: Scorecard
  - **Data source**: `bookings_latest`
  - **Metric**: `COUNT(CASE WHEN status = 'active' THEN 1 END)`
  - **Title**: "Active Bookings"
  - **Subtitle**: "Currently active"

- **Bike Utilization Rate**
  - **Chart type**: Scorecard
  - **Data source**: Blend of `bikes_latest` and `bookings_latest`
  - **Metric**: `COUNT(DISTINCT bikeId) * 100.0 / (SELECT COUNT(*) FROM bikes_latest)`
  - **Title**: "Bike Utilization (%)"
  - **Subtitle**: "Bikes with bookings"

#### 2. **Booking Analytics**
- **Booking Trends Over Time**
  - **Chart type**: Time series line chart
  - **Data source**: `bookings_latest`
  - **Dimension**: `DATE(createdAt)`
  - **Metrics**:
    - `COUNT(*)` (Total Bookings)
    - `COUNT(CASE WHEN status = 'approved' THEN 1 END)` (Approved)
    - `COUNT(CASE WHEN status = 'rejected' THEN 1 END)` (Rejected)
    - `COUNT(CASE WHEN status = 'active' THEN 1 END)` (Active)
  - **Title**: "Booking Trends"
  - **Subtitle**: "Daily booking activity"

- **Booking Status Distribution**
  - **Chart type**: Pie chart
  - **Data source**: `bookings_latest`
  - **Dimension**: `status`
  - **Metric**: `COUNT(*)`
  - **Title**: "Booking Status Distribution"
  - **Subtitle**: "Breakdown by status"

- **Revenue by Status**
  - **Chart type**: Bar chart
  - **Data source**: `bookings_latest`
  - **Dimension**: `status`
  - **Metric**: `SUM(totalCost)`
  - **Title**: "Revenue by Booking Status"
  - **Subtitle**: "Revenue breakdown"

#### 3. **User Analytics**
- **User Registration Trends**
  - **Chart type**: Time series line chart
  - **Data source**: `users_latest`
  - **Dimension**: `DATE(created_at)`
  - **Metric**: `COUNT(*)`
  - **Title**: "User Registration Trends"
  - **Subtitle**: "Daily new users"

- **User Type Distribution**
  - **Chart type**: Pie chart
  - **Data source**: `users_latest`
  - **Dimension**: `user_type`
  - **Metric**: `COUNT(*)`
  - **Title**: "User Type Distribution"
  - **Subtitle**: "Customers vs Franchises"

#### 4. **Bike Analytics**
- **Bike Status Distribution**
  - **Chart type**: Pie chart
  - **Data source**: `bikes_latest`
  - **Dimension**: `status`
  - **Metric**: `COUNT(*)`
  - **Title**: "Bike Status Distribution"
  - **Subtitle**: "Available vs Unavailable"

- **Average Price by Bike Type**
  - **Chart type**: Bar chart
  - **Data source**: `bikes_latest`
  - **Dimension**: `type`
  - **Metric**: `AVG(pricePerHour)`
  - **Title**: "Average Price by Bike Type"
  - **Subtitle**: "Price per hour"

- **Bike Utilization by Location**
  - **Chart type**: Bar chart
  - **Data source**: Blend of `bikes_latest` and `bookings_latest`
  - **Dimension**: `location`
  - **Metric**: `COUNT(DISTINCT bikeId)`
  - **Title**: "Bike Utilization by Location"
  - **Subtitle**: "Most popular locations"

#### 5. **Advanced Analytics**
- **Approval Rate Over Time**
  - **Chart type**: Time series line chart
  - **Data source**: `bookings_latest`
  - **Dimension**: `DATE(createdAt)`
  - **Metric**: `COUNT(CASE WHEN status = 'approved' THEN 1 END) * 100.0 / COUNT(*)`
  - **Title**: "Approval Rate Trend (%)"
  - **Subtitle**: "Daily approval rate"

- **Average Booking Duration**
  - **Chart type**: Scorecard
  - **Data source**: `bookings_latest`
  - **Metric**: `AVG(durationHours)`
  - **Title**: "Avg Booking Duration (Hours)"
  - **Subtitle**: "Typical rental time"

- **Revenue per User**
  - **Chart type**: Scorecard
  - **Data source**: Blend of `users_latest` and `bookings_latest`
  - **Metric**: `SUM(totalCost) / COUNT(DISTINCT userId)`
  - **Title**: "Revenue per User ($)"
  - **Subtitle**: "Average user value"

- **Top Performing Bikes**
  - **Chart type**: Table
  - **Data source**: Blend of `bikes_latest` and `bookings_latest`
  - **Dimensions**: `bikeId`, `name`, `location`
  - **Metrics**: `COUNT(*)` (Total Bookings), `SUM(totalCost)` (Total Revenue)
  - **Sort by**: Total Revenue (descending)
  - **Limit**: 10 rows
  - **Title**: "Top Performing Bikes"
  - **Subtitle**: "Highest revenue generators"

#### 6. **Real-time Metrics**
- **Recent Bookings Table**
  - **Chart type**: Table
  - **Data source**: `bookings_latest`
  - **Dimensions**: `bookingId`, `userId`, `bikeId`, `createdAt`, `status`
  - **Metrics**: `totalCost`, `durationHours`
  - **Sort by**: `createdAt` (descending)
  - **Limit**: 20 rows
  - **Title**: "Recent Bookings"
  - **Subtitle**: "Latest activity"

- **User Activity Summary**
  - **Chart type**: Table
  - **Data source**: Blend of `users_latest` and `bookings_latest`
  - **Dimensions**: `user_id`, `email`, `user_type`
  - **Metrics**: `COUNT(*)` (Total Bookings), `SUM(totalCost)` (Total Spent)
  - **Sort by**: Total Spent (descending)
  - **Limit**: 15 rows
  - **Title**: "User Activity Summary"
  - **Subtitle**: "Most active users"

**Verification**: 
- All charts should display data
- Charts should update when data changes
- No error messages in chart configurations
- Status values should be preserved correctly (not showing as "active" for all records)

### Step 4.3.1: Troubleshooting Data Issues

#### **Problem 1: Status Field Issues**
**Problem**: Status values are being converted to "active" instead of preserving original values

**Debugging Steps**:
1. **Check Lambda Logs**
   ```bash
   aws logs filter-log-events --log-group-name "/aws/lambda/DALScooter-AnalyticsExport-{suffix}" --start-time $(date -d '1 hour ago' +%s)000
   ```
   Look for debug output showing status values

2. **Check Raw DynamoDB Data**
   ```bash
   aws dynamodb scan --table-name bikes --limit 5
   aws dynamodb scan --table-name bookings --limit 5
   ```
   Verify original status values

3. **Check CSV Files in S3**
   ```bash
   aws s3 cp s3://dalscooter-analytics-{suffix}/bikes/bikes_YYYYMMDD_HHMMSS.csv -
   aws s3 cp s3://dalscooter-analytics-{suffix}/bookings/bookings_YYYYMMDD_HHMMSS.csv -
   ```
   Check if status values are correct in CSV

4. **Check BigQuery Data**
   ```sql
   SELECT status, COUNT(*) as count 
   FROM `your-project.dalscooter_analytics_{suffix}.bikes_latest` 
   GROUP BY status;
   
   SELECT status, COUNT(*) as count 
   FROM `your-project.dalscooter_analytics_{suffix}.bookings_latest` 
   GROUP BY status;
   ```

#### **Problem 2: CSV Processing Errors**
**Problem**: "CSV processing encountered too many errors" in BigQuery scheduled queries

**Debugging Steps**:
1. **Check CSV File Format**
   ```bash
   # Download and inspect CSV files
   aws s3 cp s3://dalscooter-analytics-{suffix}/bikes/bikes_YYYYMMDD_HHMMSS.csv ./bikes_sample.csv
   aws s3 cp s3://dalscooter-analytics-{suffix}/bookings/bookings_YYYYMMDD_HHMMSS.csv ./bookings_sample.csv
   
   # Check file content
   head -10 bikes_sample.csv
   head -10 bookings_sample.csv
   ```

2. **Check for Malformed Data**
   ```bash
   # Look for empty lines, extra commas, or special characters
   grep -n "^$" bikes_sample.csv
   grep -n "^$" bookings_sample.csv
   ```

3. **Validate CSV Structure**
   ```bash
   # Count columns in each row
   awk -F',' '{print NF}' bikes_sample.csv | sort | uniq -c
   awk -F',' '{print NF}' bookings_sample.csv | sort | uniq -c
   ```

4. **Check BigQuery External Table**
   ```sql
   -- Test external table directly
   SELECT COUNT(*) FROM `your-project.dalscooter_analytics_{suffix}.bikes_external` LIMIT 10;
   SELECT COUNT(*) FROM `your-project.dalscooter_analytics_{suffix}.bookings_external` LIMIT 10;
   ```

#### **Problem 3: Clearing Problematic Data and Recreating Tables**
**Problem**: External tables are pointing to malformed CSV files

**Solution Steps**:
1. **Clear Old CSV Files from S3**
   ```bash
   # List all CSV files
   aws s3 ls s3://dalscooter-analytics-{suffix}/bikes/ --recursive
   aws s3 ls s3://dalscooter-analytics-{suffix}/bookings/ --recursive
   
   # Delete old CSV files (keep only the latest)
   aws s3 rm s3://dalscooter-analytics-{suffix}/bikes/ --recursive --exclude "*" --include "*.csv"
   aws s3 rm s3://dalscooter-analytics-{suffix}/bookings/ --recursive --exclude "*" --include "*.csv"
   ```

2. **Drop and Recreate External Tables in BigQuery Console**
   ```sql
   -- Drop existing external tables
   DROP TABLE IF EXISTS `your-project.dalscooter_analytics_{suffix}.bikes_external`;
   DROP TABLE IF EXISTS `your-project.dalscooter_analytics_{suffix}.bookings_external`;
   DROP TABLE IF EXISTS `your-project.dalscooter_analytics_{suffix}.users_external`;
   ```

3. **Recreate External Tables** (Follow Step 3.3 in the main guide)

4. **Trigger New Lambda Execution**
   ```bash
   # Invoke Lambda manually to generate new CSV files
   aws lambda invoke --function-name DALScooter-AnalyticsExport-{suffix} response.json
   ```

5. **Wait for GCS Transfer** (1 hour) or manually copy files
   ```bash
   # Manual copy if needed
   gsutil cp s3://dalscooter-analytics-{suffix}/bikes/* gs://dalscooter-analytics-{suffix}/bikes/
   gsutil cp s3://dalscooter-analytics-{suffix}/bookings/* gs://dalscooter-analytics-{suffix}/bookings/
   gsutil cp s3://dalscooter-analytics-{suffix}/users/* gs://dalscooter-analytics-{suffix}/users/
   ```

6. **Test External Tables**
   ```sql
   -- Test new external tables
   SELECT COUNT(*) FROM `your-project.dalscooter_analytics_{suffix}.bikes_external`;
   SELECT COUNT(*) FROM `your-project.dalscooter_analytics_{suffix}.bookings_external`;
   SELECT COUNT(*) FROM `your-project.dalscooter_analytics_{suffix}.users_external`;
   ```

**Common Solutions**:
- **Issue**: DynamoDB item structure not being parsed correctly
  - **Fix**: Updated Lambda function with better conversion logic
- **Issue**: Status field missing or null
  - **Fix**: Added default value handling in CSV export
- **Issue**: Data type conversion problems
  - **Fix**: Added explicit string conversion for status field
- **Issue**: Malformed CSV data
  - **Fix**: Added data validation and cleaning in Lambda function
- **Issue**: Timestamp format issues
  - **Fix**: Standardized timestamp handling
- **Issue**: Numeric field parsing errors
  - **Fix**: Changed schema to use STRING for numeric fields initially
- **Issue**: External tables pointing to bad data
  - **Fix**: Clear old files and recreate external tables

### Step 4.4: Add Filters and Styling

**Action**: Add filters and style the dashboard
1. **Date Range Filter**
   - Add date range control
   - Connect to all charts
   - Set default range to last 30 days

2. **Franchise Filter** (if needed)
   - Add dropdown filter for `user_type = 'franchise'`
   - Connect to relevant charts

3. **Style Dashboard**
   - Use consistent colors (blue theme)
   - Add DALScooter branding
   - Make it responsive
   - Set page size to "Desktop"

**Verification**: 
- Filters should work correctly
- Dashboard should look professional
- All elements should be properly aligned

### Step 4.5: Get Embed URL

**Action**: Share dashboard and get embed URL
1. **Share Dashboard**
   - Click "Share" button (top right)
   - Click "Copy link"
   - Set permissions to "Anyone with the link can view"
   - Copy the embed URL

2. **Update Frontend**
   - Open `frontend/src/pages/AdminDashboard.jsx`
   - Replace the placeholder URL with your actual embed URL

**Verification**: 
- Embed URL should be accessible
- Dashboard should load in a new tab
- No authentication errors

## 🔧 Phase 5: Test Complete Pipeline

### Step 5.1: Verify End-to-End Data Flow

**Action**: Test the complete pipeline
```bash
# 1. Check Lambda execution
aws logs filter-log-events --log-group-name "/aws/lambda/DALScooter-AnalyticsExport-{suffix}" --start-time $(date -d '30 minutes ago' +%s)000

# 2. Check S3 files
aws s3 ls s3://dalscooter-analytics-{suffix}/ --recursive

# 3. Check GCS files
gsutil ls gs://dalscooter-analytics-{suffix}/

# 4. Check BigQuery data
bq query --use_legacy_sql=false "SELECT COUNT(*) FROM \`your-project.dalscooter_analytics_{suffix}.users_latest\`"
bq query --use_legacy_sql=false "SELECT COUNT(*) FROM \`your-project.dalscooter_analytics_{suffix}.bikes_latest\`"
bq query --use_legacy_sql=false "SELECT COUNT(*) FROM \`your-project.dalscooter_analytics_{suffix}.bookings_latest\`"
```

**Verification**: 
- Lambda should execute every 10 minutes
- S3 should contain CSV files
- GCS should contain CSV files (after 1 hour)
- BigQuery should contain data in latest tables

### Step 5.2: Test Frontend Integration

**Action**: Deploy and test frontend
```bash
# Build frontend
cd frontend
npm run build

# Deploy to your hosting service
# (Follow your deployment process)
```

**Verification**: 
- Navigate to `/admin` route
- Login as a franchise user
- Dashboard should load correctly
- Data should be visible in charts

## 🛠️ Troubleshooting Guide

### Common Issues and Solutions

#### Issue 1: Lambda Not Executing
**Symptoms**: No CSV files in S3
**Diagnosis**: 
```bash
# Check CloudWatch rule
aws events list-rules --name-prefix "analytics-export-schedule"

# Check Lambda permissions
aws lambda get-function --function-name DALScooter-AnalyticsExport-{suffix}
```
**Solution**: Verify CloudWatch rule is enabled and Lambda has proper IAM permissions

#### Issue 2: Data Not Transferring to GCS
**Symptoms**: CSV files in S3 but not in GCS
**Diagnosis**: 
```bash
# Check transfer job status
# Go to GCS Transfer Service console

# Test manual transfer
aws s3 cp s3://dalscooter-analytics-{suffix}/users/users_*.csv - | gsutil cp - gs://dalscooter-analytics-{suffix}/test.csv
```
**Solution**: Verify AWS credentials and transfer job configuration

#### Issue 3: BigQuery Tables Empty
**Symptoms**: No data in BigQuery tables
**Diagnosis**: 
```bash
# Check if data exists in GCS
gsutil ls gs://dalscooter-analytics-{suffix}/

# Test manual load
bq load --source_format=CSV --skip_leading_rows=1 --autodetect dalscooter_analytics_{suffix}.test_table gs://dalscooter-analytics-{suffix}/users/*.csv
```
**Solution**: Verify CSV format and BigQuery schema compatibility

#### Issue 4: Dashboard Not Loading
**Symptoms**: Looker Studio dashboard shows errors
**Diagnosis**: 
- Check embed URL permissions
- Verify BigQuery data source access
- Test embed URL in browser
**Solution**: Ensure dashboard is shared with correct permissions

### Monitoring Commands

```bash
# Monitor Lambda execution
aws logs tail /aws/lambda/DALScooter-AnalyticsExport-{suffix} --follow

# Monitor S3 file creation
watch -n 60 "aws s3 ls s3://dalscooter-analytics-{suffix}/ --recursive | wc -l"

# Monitor BigQuery data
bq query --use_legacy_sql=false "SELECT COUNT(*) as total_rows FROM \`your-project.dalscooter_analytics_{suffix}.users_latest\`"
```

## 📝 Maintenance Checklist

### Daily Checks
- [ ] Lambda function executing successfully
- [ ] CSV files being created in S3
- [ ] Data transferring to GCS
- [ ] BigQuery tables being updated
- [ ] Dashboard accessible and showing data

### Weekly Checks
- [ ] Review CloudWatch logs for errors
- [ ] Check BigQuery usage and costs
- [ ] Verify data quality and consistency
- [ ] Test dashboard functionality

### Monthly Checks
- [ ] Review and optimize Lambda performance
- [ ] Check for schema changes needed
- [ ] Review and update dashboard visualizations
- [ ] Monitor overall pipeline performance

## 🎯 Success Criteria Checklist

- [ ] ✅ Lambda exports data every 10 minutes
- [ ] ✅ CSV files appear in S3 bucket
- [ ] ✅ Data transfers from S3 to GCS every hour
- [ ] ✅ BigQuery tables contain current data
- [ ] ✅ Scheduled queries update latest tables
- [ ] ✅ Looker Studio dashboard displays correctly
- [ ] ✅ Frontend admin page loads dashboard
- [ ] ✅ Franchise users can access analytics
- [ ] ✅ All visualizations show meaningful data

## 📞 Support and Next Steps

If you encounter issues:
1. Check the troubleshooting section above
2. Review CloudWatch logs for detailed error messages
3. Test each component individually
4. Verify all verification steps pass

**Next Steps After Setup**:
1. Monitor the pipeline for 24-48 hours
2. Set up alerts for failures
3. Optimize performance based on usage patterns
4. Add additional metrics as needed

---

**Note**: This setup creates a near real-time analytics pipeline. The data will be approximately 70 minutes behind real-time due to the 10-minute Lambda export + 1-hour GCS transfer schedule. 