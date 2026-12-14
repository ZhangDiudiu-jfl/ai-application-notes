param(
    [Parameter(Mandatory = $true)][double]$TargetPlantsPerHa,
    [Parameter(Mandatory = $true)][double]$ThousandSeedWeightG,
    [Parameter(Mandatory = $true)][double]$GerminationRate,
    [Parameter(Mandatory = $true)][double]$PurityRate,
    [Parameter(Mandatory = $true)][double]$FieldEstablishmentRate
)

$fractions = @{
    GerminationRate = $GerminationRate
    PurityRate = $PurityRate
    FieldEstablishmentRate = $FieldEstablishmentRate
}

foreach ($entry in $fractions.GetEnumerator()) {
    if ($entry.Value -le 0 -or $entry.Value -gt 1) {
        Write-Error "$($entry.Key) must be greater than 0 and at most 1."
        exit 1
    }
}

if ($TargetPlantsPerHa -le 0 -or $ThousandSeedWeightG -le 0) {
    Write-Error "TargetPlantsPerHa and ThousandSeedWeightG must be positive."
    exit 1
}

$kgPerHa = $TargetPlantsPerHa * $ThousandSeedWeightG /
    (1000000 * $GerminationRate * $PurityRate * $FieldEstablishmentRate)
$kgPerMu = $kgPerHa / 15

[PSCustomObject]@{
    TargetPlantsPerHa = [math]::Round($TargetPlantsPerHa)
    ThousandSeedWeightG = $ThousandSeedWeightG
    GerminationRate = $GerminationRate
    PurityRate = $PurityRate
    FieldEstablishmentRate = $FieldEstablishmentRate
    EstimatedSeedKgPerHa = [math]::Round($kgPerHa, 2)
    EstimatedSeedKgPerMu = [math]::Round($kgPerMu, 2)
    Note = "Estimate only; calibrate the planter and adjust after field establishment is verified."
} | Format-List
