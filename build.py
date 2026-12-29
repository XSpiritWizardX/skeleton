"""Embed the shared Blood rule expressions in the offline browser game."""
from pathlib import Path
import re

root = Path(__file__).resolve().parent
source = (root / "main.blood").read_text()
pattern = r"pub fn (\w+)\(([^)]*)\) -> (?:u64|bool) \{\s*([\w +*>&=]+)\s*\}"
functions = []
for name, params, expression in re.findall(pattern, source):
    names = [param.split(":")[0].strip() for param in params.split(",")]
    functions.append(f"function {name}({', '.join(names)}) {{ return {expression.strip()}; }}")
if len(functions) != source.count("pub fn ") - 1:
    raise ValueError("Unsupported Blood rule. Update the browser build before release.")
page = (root / "arena.html").read_text()
(root / "index.html").write_text(page.replace("/* BLOOD_RULES */", "\n".join(functions)))
