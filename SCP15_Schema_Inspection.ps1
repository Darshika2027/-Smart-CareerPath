
$ErrorActionPreference = "Stop"

Set-Location "$env:USERPROFILE\Desktop\SmartCareerPath_Repo"

$csv = Import-Csv ".\SCP15_Database_Inspection\Pooler_Details.csv" |
    Select-Object -First 1

if (-not $csv.Host -or -not $csv.Username) {
    throw "Pooler details missing."
}

$queries = @(
    @{
        Name = "TABLE COLUMNS"
        Sql = @"
SELECT table_name, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name IN ('profiles','internships','career_categories','skills','internship_skills')
ORDER BY table_name, ordinal_position;
"@
    },
    @{
        Name = "FOREIGN KEYS"
        Sql = @"
SELECT tc.table_name, kcu.column_name,
       ccu.table_name AS referenced_table,
       ccu.column_name AS referenced_column
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name
 AND tc.constraint_schema = kcu.constraint_schema
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name
 AND ccu.constraint_schema = tc.constraint_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_schema = 'public'
AND tc.table_name IN ('profiles','internships','career_categories','skills','internship_skills')
ORDER BY tc.table_name, kcu.column_name;
"@
    },
    @{
        Name = "RLS POLICIES"
        Sql = @"
SELECT tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('profiles','internships','career_categories','skills','internship_skills')
ORDER BY tablename, policyname;
"@
    }
)

Write-Host "SCP-15 READ-ONLY SCHEMA INSPECTION" -ForegroundColor Cyan
Write-Host "Host: $($csv.Host)"
Write-Host "Port: $($csv.Port)"
Write-Host "Database: $($csv.Database)"
Write-Host "Username: $($csv.Username)"

$env:PGPASSWORD = Read-Host "Enter your NEW database password"

try {
    foreach ($item in $queries) {
        Write-Host "`n===== $($item.Name) =====" -ForegroundColor Yellow

        & psql `
            -h $csv.Host `
            -p $csv.Port `
            -U $csv.Username `
            -d $csv.Database `
            -X `
            -v ON_ERROR_STOP=1 `
            -c $item.Sql

        if ($LASTEXITCODE -ne 0) {
            throw "Inspection failed: $($item.Name)"
        }
    }
}
finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}

Write-Host "`nREAD-ONLY INSPECTION COMPLETED." -ForegroundColor Green
Write-Host "No database changes were made."
