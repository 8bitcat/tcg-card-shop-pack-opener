#!/bin/bash
# Alla proven, sex åt gången: bash tools/alla-prov.sh → en rad per prov, loggar i tools/out/prov/
mkdir -p tools/out/prov
kor() { timeout 170 node tools/$1.mjs $2 $3 > tools/out/prov/$1$2.log 2>&1; k=$?; f=$(grep -ciE "✗|\bFEL\b|sidfel|fail|error" tools/out/prov/$1$2.log); echo "$1 $2: kod $k, felrader $f · $(tail -1 tools/out/prov/$1$2.log | cut -c1-110)"; }
export -f kor
printf '%s\n' "prov sv" "prov en" prov-duell prov-duellregler "i18n koll" prov-inred prov-utseende prov-turnering prov-handelse prov-handelselank prov-kommersnart prov-pass prov-exp prov-serier prov-dela prov-bitrade prov-erbj prov-hylla prov-bud prov-riv prov-pop prov-dorr prov-mynt prov-skak prov-ficka prov-gradera prov-marknad prov-matning | xargs -P 6 -I{} bash -c 'kor {}'
