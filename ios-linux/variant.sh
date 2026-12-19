# Varianten för bygget i WSL (kopierat från mobilfabriken/ios-linux, 2026-12-13). TCG Card Shop har bara en variant.
#   . ios-linux/variant.sh [tcgcardshop]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-tcgcardshop}
case "$VARIANT" in
  tcgcardshop) APPNAMN=TCGCardShop; BUNDLE=io.eightbitcat.tcgcardshoppackopener; APPID=6849284116; NAMN="TCG Card Shop"; SCHEMA=tcgcardshop ;;
  *) echo "okänd variant «$VARIANT» (tcgcardshop)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
