-- =====================================================================
-- Kal's Custom Item + Lock Baru (Wave 1) — TEMPLATE Type0 GTPS Cloud
-- =====================================================================
-- STATUS: rancangan. Item di file ini BELUM terpasang di server.
--
-- Cara pakai yang benar:
--   1. Di panel BETESTERS, buka item sejenis (Small Lock / Big Lock /
--      World Lock / consumable vanilla / sayap vanilla) dan salin SEMUA
--      nilai field-nya ke tabel CLONE_* di bawah. Field enum yang salah
--      bisa membuat item tak terlihat / berperilaku salah, jadi jangan
--      asal isi 0 untuk item yang akan dirilis.
--   2. Cek ID usulan (genap 21000-24999) belum dipakai item lain di panel.
--   3. Tempel file ini ke Lua Scripts panel, aktifkan, lalu uji di world
--      test dengan akun uji sebelum diberikan ke pemain.
--
-- Semua field mengikuti daftar wajib registerLuaItem di dokumentasi
-- https://dash.gtps.cloud/docs/globals :
-- id, effect_id, editable_type, item_category, action_type, name,
-- texture, texture_hash, item_kind, texture_x, texture_y,
-- collision_type, extra_file, break_hits, reset_time, grow_time,
-- clothing_type, rarity, description, on_equip, on_remove, playmod,
-- chi, is_farmable, hit_sound_type, extra_options, extra_options_2,
-- punch_options, audio_volume, seed_base, seed_overlay, tree_base,
-- tree_leaves, seed_color_r/g/b/a, tree_color_r/g/b/a.
-- =====================================================================

if registerLuaItem == nil then
    -- Panel Type1/GrowBuildo tidak punya registerLuaItem: item dibuat
    -- lewat katalog Item Manager panel, Lua hanya membaca/mendaftarkan
    -- handler. Jangan paksa file ini di jalur Type1.
    print("[Kal's] registerLuaItem tidak tersedia — pakai jalur katalog panel (Type1).")
else
    local function cloneWith(base, overrides)
        local cfg = {}
        for key, value in pairs(base) do cfg[key] = value end
        for key, value in pairs(overrides) do cfg[key] = value end
        return cfg
    end

    -- Salin dari Small Lock di panel (perilaku lock area kecil).
    local LOCK_SMALL_CLONE = {
        effect_id = 0, editable_type = 0, item_category = 0, action_type = 0,
        texture = "TODO_TEXTURE_FROM_SMALL_LOCK", texture_hash = 0,
        item_kind = 0, texture_x = 0, texture_y = 0, collision_type = 0,
        extra_file = "", break_hits = 0, reset_time = 0, grow_time = 0,
        clothing_type = 0, on_equip = "", on_remove = "", playmod = "",
        chi = "other", is_farmable = 0, hit_sound_type = 0,
        extra_options = "", extra_options_2 = "", punch_options = "",
        audio_volume = 0, seed_base = 0, seed_overlay = 0,
        tree_base = 0, tree_leaves = 0,
        seed_color_r = 0, seed_color_g = 0, seed_color_b = 0, seed_color_a = 0,
        tree_color_r = 0, tree_color_g = 0, tree_color_b = 0, tree_color_a = 0,
    }

    -- Salin dari Big Lock di panel (perilaku lock area besar).
    local LOCK_BIG_CLONE = {
        effect_id = 0, editable_type = 0, item_category = 0, action_type = 0,
        texture = "TODO_TEXTURE_FROM_BIG_LOCK", texture_hash = 0,
        item_kind = 0, texture_x = 0, texture_y = 0, collision_type = 0,
        extra_file = "", break_hits = 0, reset_time = 0, grow_time = 0,
        clothing_type = 0, on_equip = "", on_remove = "", playmod = "",
        chi = "other", is_farmable = 0, hit_sound_type = 0,
        extra_options = "", extra_options_2 = "", punch_options = "",
        audio_volume = 0, seed_base = 0, seed_overlay = 0,
        tree_base = 0, tree_leaves = 0,
        seed_color_r = 0, seed_color_g = 0, seed_color_b = 0, seed_color_a = 0,
        tree_color_r = 0, tree_color_g = 0, tree_color_b = 0, tree_color_a = 0,
    }

    -- Salin dari World Lock di panel (perilaku lock satu world).
    local LOCK_WORLD_CLONE = {
        effect_id = 0, editable_type = 0, item_category = 0, action_type = 0,
        texture = "TODO_TEXTURE_FROM_WORLD_LOCK", texture_hash = 0,
        item_kind = 0, texture_x = 0, texture_y = 0, collision_type = 0,
        extra_file = "", break_hits = 0, reset_time = 0, grow_time = 0,
        clothing_type = 0, on_equip = "", on_remove = "", playmod = "",
        chi = "other", is_farmable = 0, hit_sound_type = 0,
        extra_options = "", extra_options_2 = "", punch_options = "",
        audio_volume = 0, seed_base = 0, seed_overlay = 0,
        tree_base = 0, tree_leaves = 0,
        seed_color_r = 0, seed_color_g = 0, seed_color_b = 0, seed_color_a = 0,
        tree_color_r = 0, tree_color_g = 0, tree_color_b = 0, tree_color_a = 0,
    }

    -- Salin dari consumable vanilla di panel (mis. Valentine).
    -- EFEK pemakaiannya (berkah + XP) butuh handler script terpisah;
    -- mendaftarkan item saja tidak menjalankan efek itu.
    local CONSUMABLE_CLONE = {
        effect_id = 0, editable_type = 0, item_category = 0, action_type = 0,
        texture = "TODO_TEXTURE_FROM_CONSUMABLE", texture_hash = 0,
        item_kind = 0, texture_x = 0, texture_y = 0, collision_type = 0,
        extra_file = "", break_hits = 0, reset_time = 0, grow_time = 0,
        clothing_type = 0, on_equip = "", on_remove = "", playmod = "",
        chi = "other", is_farmable = 0, hit_sound_type = 0,
        extra_options = "", extra_options_2 = "", punch_options = "",
        audio_volume = 0, seed_base = 0, seed_overlay = 0,
        tree_base = 0, tree_leaves = 0,
        seed_color_r = 0, seed_color_g = 0, seed_color_b = 0, seed_color_a = 0,
        tree_color_r = 0, tree_color_g = 0, tree_color_b = 0, tree_color_a = 0,
    }

    -- Salin dari sayap vanilla di panel (mis. Angel Wings).
    local WINGS_CLONE = {
        effect_id = 0, editable_type = 0, item_category = 0, action_type = 0,
        texture = "TODO_TEXTURE_FROM_WINGS", texture_hash = 0,
        item_kind = 0, texture_x = 0, texture_y = 0, collision_type = 0,
        extra_file = "", break_hits = 0, reset_time = 0, grow_time = 0,
        clothing_type = 0, on_equip = "", on_remove = "", playmod = "",
        chi = "other", is_farmable = 0, hit_sound_type = 0,
        extra_options = "", extra_options_2 = "", punch_options = "",
        audio_volume = 0, seed_base = 0, seed_overlay = 0,
        tree_base = 0, tree_leaves = 0,
        seed_color_r = 0, seed_color_g = 0, seed_color_b = 0, seed_color_a = 0,
        tree_color_r = 0, tree_color_g = 0, tree_color_b = 0, tree_color_a = 0,
    }

    -- Salin dari blok/crystal vanilla di panel. Seed (ID+1) otomatis
    -- terdaftar; samakan warna seed/tree dengan hasil cloning.
    local BLOCK_CLONE = {
        effect_id = 0, editable_type = 0, item_category = 0, action_type = 0,
        texture = "TODO_TEXTURE_FROM_BLOCK", texture_hash = 0,
        item_kind = 0, texture_x = 0, texture_y = 0, collision_type = 0,
        extra_file = "", break_hits = 0, reset_time = 0, grow_time = 0,
        clothing_type = 0, on_equip = "", on_remove = "", playmod = "",
        chi = "other", is_farmable = 1, hit_sound_type = 0,
        extra_options = "", extra_options_2 = "", punch_options = "",
        audio_volume = 0, seed_base = 0, seed_overlay = 0,
        tree_base = 0, tree_leaves = 0,
        seed_color_r = 0, seed_color_g = 0, seed_color_b = 0, seed_color_a = 0,
        tree_color_r = 0, tree_color_g = 0, tree_color_b = 0, tree_color_a = 0,
    }

    local function registerKalLock(clone, id, name, rarity, description)
        registerLuaItem(cloneWith(clone, {
            id = id, name = name, rarity = rarity, description = description,
        }))
    end

    registerKalLock(LOCK_SMALL_CLONE, 21000, "Kal's Starter Lock", 10,
        "Lock area kecil untuk pemain baru Kal's.")
    registerKalLock(LOCK_BIG_CLONE, 21002, "Kal's Vault Lock", 50,
        "Lock area besar untuk rumah/vault veteran Kal's.")
    registerKalLock(LOCK_WORLD_CLONE, 21004, "Kal's Fortress Lock", 100,
        "Lock satu world untuk guild/base besar Kal's.")

    registerLuaItem(cloneWith(CONSUMABLE_CLONE, {
        id = 21006, name = "Kal's Blessing Charm", rarity = 40,
        description = "Jimat berkah Kal's. Dipakai ke pemain lain untuk memberi ucapan berkah.",
    }))

    registerLuaItem(cloneWith(WINGS_CLONE, {
        id = 21008, name = "Kal's Dawn Wings", rarity = 80,
        description = "Sayap fajar khas Kal's untuk pemain lama & pemenang event.",
    }))

    registerLuaItem(cloneWith(BLOCK_CLONE, {
        id = 21010, name = "Kal's Crystal Block", rarity = 15,
        description = "Blok kristal bangunan khas Kal's, bisa ditanam dari seed kristal.",
    }))

    print("[Kal's] 6 item/lock rancangan terdaftar (21000-21010). Uji di world test sebelum dipakai pemain.")
end
