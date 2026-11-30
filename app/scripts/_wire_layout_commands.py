P = 'src/lib.rs'
s = open(P, encoding='utf-8').read()

# module registration
old_mod = "pub mod folder_layout;"
assert old_mod in s
s = s.replace(old_mod, "pub mod folder_layout;\npub mod folder_layout_sync;", 1)

# command registration next to the existing folder commands
anchor = "            commands::cmd_move_folder,"
assert anchor in s
s = s.replace(
    anchor,
    """            commands::cmd_backup_folder_layout,
            commands::cmd_restore_folder_layout,
            commands::cmd_auto_restore_folder_layout,
""" + anchor,
    1,
)

open(P, 'w', encoding='utf-8').write(s)
print('lib.rs wired')
