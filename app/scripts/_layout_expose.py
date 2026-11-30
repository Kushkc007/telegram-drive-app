import re

P = 'src/folder_layout.rs'
s = open(P, encoding='utf-8').read()

pairs = [
    ("struct SavedLayout {", "pub(crate) struct SavedLayout {"),
    ("struct SavedGroup {", "pub(crate) struct SavedGroup {"),
    ("struct SavedFolder {", "pub(crate) struct SavedFolder {"),
    ("fn read_tables(connection: &Connection)", "pub(crate) fn read_tables(connection: &Connection)"),
    ("fn write_tables(connection: &Connection, layout: &SavedLayout)", "pub(crate) fn write_tables(connection: &Connection, layout: &SavedLayout)"),
]
for old, new in pairs:
    assert old in s, old
    s = s.replace(old, new, 1)

# fields must be readable/writable from the sync module
for struct_name in ("SavedLayout", "SavedGroup", "SavedFolder"):
    start = s.index(f"pub(crate) struct {struct_name} {{")
    end = s.index("}", start)
    block = s[start:end]
    fixed = re.sub(r"\n    (\w+):", r"\n    pub(crate) \1:", block)
    s = s[:start] + fixed + s[end:]

open(P, 'w', encoding='utf-8').write(s)
print("folder_layout internals exposed")
