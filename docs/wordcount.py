"""Count words in each ```text block of ROUND1_SUBMISSIONS.md and check the activity limits."""
import re
from pathlib import Path

md = (Path(__file__).parent / "ROUND1_SUBMISSIONS.md").read_text(encoding="utf-8")
limits = [("Activity 01", 50, 500), ("Activity 02", 80, 800), ("Activity 03", 50, 500)]
blocks = re.findall(r"```text\n(.*?)```", md, re.S)
for (name, lo, hi), text in zip(limits, blocks):
    n = len(text.split())
    print(f"{name}: {n} words ({'OK' if lo <= n <= hi else 'OUT OF RANGE'} {lo}-{hi})")
