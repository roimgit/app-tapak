import os
import sys
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

# ==========================================
# 1. GENERATE ERD DIAGRAM (PNG & SVG)
# ==========================================

def generate_erd_image():
    print("Generating ERD diagram image...")
    fig, ax = plt.subplots(figsize=(24, 15), dpi=300)
    fig.patch.set_facecolor('#0B0F19')
    ax.set_facecolor('#0B0F19')
    ax.set_xlim(0, 240)
    ax.set_ylim(0, 150)
    ax.axis('off')

    # Color Palette
    BG_CARD = '#151D2F'
    BORDER_CARD = '#2A3B5C'
    HEADER_BLUE = '#3D77EE'
    HEADER_DARK = '#1E293B'
    TEXT_WHITE = '#FFFFFF'
    TEXT_MUTED = '#94A3B8'
    TEXT_KEY = '#38BDF8'
    TEXT_TYPE = '#A5B4FC'
    ARROW_COLOR = '#3D77EE'
    ENUM_BG = '#1A243B'

    tables = {
        'users': {
            'x': 15, 'y': 85, 'w': 46, 'h': 48,
            'title': 'users',
            'desc': 'Manajemen Pengguna & Auth',
            'fields': [
                ('PK', 'id', 'String (cuid)'),
                ('UQ', 'email', 'String'),
                ('  ', 'name', 'String?'),
                ('  ', 'phone', 'String?'),
                ('  ', 'password_hash', 'String?'),
                ('  ', 'role', 'String ("USER")'),
                ('  ', 'is_verified', 'Boolean (false)'),
                ('  ', 'created_at', 'DateTime'),
                ('  ', 'updated_at', 'DateTime'),
            ]
        },
        'listings': {
            'x': 90, 'y': 65, 'w': 62, 'h': 78,
            'title': 'listings',
            'desc': 'Entitas Properti & PostGIS Spasial',
            'fields': [
                ('PK', 'id', 'String (cuid)'),
                ('UQ', 'slug', 'String'),
                ('FK', 'owner_id', 'String? -> users.id'),
                ('  ', 'title', 'String'),
                ('  ', 'price', 'Decimal(15,2)'),
                ('  ', 'deposit', 'Decimal(15,2)?'),
                ('  ', 'maintenance_fee', 'Decimal(15,2)? (IPL)'),
                ('  ', 'utility_estimate', 'Decimal(15,2)?'),
                ('EN', 'verification_tier', 'VerificationTier'),
                ('EN', 'transaction_type', 'TransactionType'),
                ('EN', 'certificate_type', 'CertificateType?'),
                ('EN', 'price_status', 'PriceStatus?'),
                ('  ', 'property_type', 'String'),
                ('  ', 'area_sqm', 'Float (Luas Bangunan)'),
                ('  ', 'land_area_sqm', 'Float? (Luas Tanah)'),
                ('  ', 'city, district', 'String'),
                ('  ', 'latitude, longitude', 'Float'),
                ('SP', 'location', 'geometry(Point, 4326)'),
                ('  ', 'images, amenities', 'String[]'),
                ('  ', 'approval_status', 'String ("APPROVED")'),
                ('  ', 'is_available', 'Boolean (true)'),
            ]
        },
        'nearby_amenities': {
            'x': 180, 'y': 85, 'w': 48, 'h': 48,
            'title': 'nearby_amenities',
            'desc': 'Fasilitas Sekitar / POI (Radius 1km)',
            'fields': [
                ('PK', 'id', 'String (uuid)'),
                ('FK', 'listing_id', 'String -> listings.id'),
                ('EN', 'category', 'AmenityCategory'),
                ('  ', 'name', 'String'),
                ('  ', 'distance', 'String (misal: "450 m")'),
                ('  ', 'duration', 'String (misal: "5 mnt")'),
                ('  ', 'latitude', 'Float'),
                ('  ', 'longitude', 'Float'),
                ('  ', 'created_at', 'DateTime'),
            ]
        },
        'subscriptions': {
            'x': 15, 'y': 15, 'w': 46, 'h': 46,
            'title': 'subscriptions',
            'desc': 'Paket Langganan Kuota Iklan',
            'fields': [
                ('PK', 'id', 'String (cuid)'),
                ('FK', 'user_id', 'String? -> users.id'),
                ('  ', 'package_name', 'String'),
                ('  ', 'quota_total', 'Int'),
                ('  ', 'quota_used', 'Int (0)'),
                ('  ', 'start_date', 'DateTime'),
                ('  ', 'end_date', 'DateTime'),
                ('  ', 'is_active', 'Boolean (true)'),
                ('  ', 'created_at', 'DateTime'),
            ]
        },
        'payments': {
            'x': 90, 'y': 12, 'w': 62, 'h': 42,
            'title': 'payments',
            'desc': 'Transaksi & Settlement Gateway',
            'fields': [
                ('PK', 'id', 'String (cuid)'),
                ('UQ', 'order_id', 'String'),
                ('FK', 'user_id', 'String? -> users.id'),
                ('FK', 'subscription_id', 'String? -> sub.id'),
                ('  ', 'amount', 'Decimal(15,2)'),
                ('  ', 'payment_method', 'String (QRIS, VA)'),
                ('  ', 'reference_no', 'String?'),
                ('  ', 'va_number, qr_url', 'String?'),
                ('EN', 'status', 'PaymentStatus (PENDING)'),
            ]
        },
        'ad_bookings': {
            'x': 180, 'y': 15, 'w': 48, 'h': 46,
            'title': 'ad_bookings',
            'desc': 'Slot Iklan Banner & Billboard',
            'fields': [
                ('PK', 'id', 'String (cuid)'),
                ('FK', 'user_id', 'String? -> users.id'),
                ('  ', 'slot_type', 'String (BILLBOARD)'),
                ('  ', 'owner_email', 'String'),
                ('  ', 'title', 'String'),
                ('  ', 'image_url', 'String'),
                ('  ', 'start_date, end_date', 'DateTime'),
                ('  ', 'amount_paid', 'Decimal(15,2)'),
                ('  ', 'status', 'String (PENDING)'),
            ]
        }
    }

    # Draw Tables
    for name, tbl in tables.items():
        x, y, w, h = tbl['x'], tbl['y'], tbl['w'], tbl['h']
        
        # Outer Card Shadow / Border Box
        rect = patches.FancyBboxPatch((x, y), w, h,
                                      boxstyle="round,pad=0.5,rounding_size=2.0",
                                      facecolor=BG_CARD, edgecolor=BORDER_CARD, linewidth=1.8)
        ax.add_patch(rect)

        # Header Box
        header_h = 7.5
        header_rect = patches.FancyBboxPatch((x, y + h - header_h), w, header_h,
                                             boxstyle="round,pad=0.2,rounding_size=1.5",
                                             facecolor=HEADER_BLUE, edgecolor='none')
        ax.add_patch(header_rect)

        # Title Text
        ax.text(x + 2.5, y + h - 3.2, f"TABLE: {tbl['title']}", 
                fontsize=11, fontweight='bold', color=TEXT_WHITE, family='sans-serif')
        ax.text(x + 2.5, y + h - 5.8, tbl['desc'], 
                fontsize=7.5, color='#DCE7FE', family='sans-serif')

        # Fields
        cur_y = y + h - header_h - 3.5
        line_step = (h - header_h - 4.5) / len(tbl['fields'])
        for key_type, col_name, data_type in tbl['fields']:
            # Key Tag
            if key_type == 'PK':
                ax.text(x + 1.8, cur_y, 'PK', fontsize=7.5, fontweight='bold', color='#F59E0B')
            elif key_type == 'FK':
                ax.text(x + 1.8, cur_y, 'FK', fontsize=7.5, fontweight='bold', color='#38BDF8')
            elif key_type == 'UQ':
                ax.text(x + 1.8, cur_y, 'UQ', fontsize=7.5, fontweight='bold', color='#A855F7')
            elif key_type == 'EN':
                ax.text(x + 1.8, cur_y, 'EN', fontsize=7.5, fontweight='bold', color='#10B981')
            elif key_type == 'SP':
                ax.text(x + 1.8, cur_y, 'GIS', fontsize=7.5, fontweight='bold', color='#EC4899')

            # Column Name
            ax.text(x + 6.5, cur_y, col_name, fontsize=8, fontweight='semibold', color=TEXT_WHITE)
            # Data Type
            ax.text(x + w - 1.5, cur_y, data_type, fontsize=7.2, color=TEXT_MUTED, ha='right')
            
            cur_y -= line_step

    # Draw Relation Lines with Arrows & Labels
    def draw_relation(start_xy, end_xy, label, label_pos=(0, 0)):
        ax.annotate('', xy=end_xy, xytext=start_xy,
                    arrowprops=dict(arrowstyle="-|>", color=ARROW_COLOR, lw=2, mutation_scale=16))
        mid_x = (start_xy[0] + end_xy[0]) / 2 + label_pos[0]
        mid_y = (start_xy[1] + end_xy[1]) / 2 + label_pos[1]
        ax.text(mid_x, mid_y, label, fontsize=8, fontweight='bold', color='#60A5FA',
                bbox=dict(boxstyle="round,pad=0.3", facecolor='#0F172A', edgecolor='#3B82F6', alpha=0.9))

    # 1. users (1) -> (N) listings
    draw_relation((61, 105), (90, 105), "1 : N (owner_id)\n[onDelete: SetNull]")

    # 2. listings (1) -> (N) nearby_amenities
    draw_relation((152, 110), (180, 110), "1 : N (listing_id)\n[onDelete: Cascade]")

    # 3. users (1) -> (N) subscriptions
    draw_relation((38, 85), (38, 61), "1 : N (user_id)\n[Cascade]")

    # 4. users (1) -> (N) payments
    draw_relation((61, 90), (90, 45), "1 : N (user_id)\n[Cascade]", label_pos=(-2, 0))

    # 5. subscriptions (1) -> (N) payments
    draw_relation((61, 35), (90, 35), "1 : N (subscription_id)\n[SetNull]")

    # 6. users (1) -> (N) ad_bookings
    draw_relation((61, 86), (180, 45), "1 : N (user_id)\n[SetNull]", label_pos=(10, 8))

    # Title & Legend Box
    title_box = patches.FancyBboxPatch((15, 137), 213, 10,
                                       boxstyle="round,pad=0.4,rounding_size=1.5",
                                       facecolor='#1E293B', edgecolor='#3D77EE', linewidth=1.5)
    ax.add_patch(title_box)
    ax.text(20, 143, "TAPAK. PROPRIETARY SYSTEM — ENTITY RELATIONSHIP DIAGRAM (ERD)", 
            fontsize=15, fontweight='bold', color=TEXT_WHITE)
    ax.text(20, 139.5, "PostgreSQL 16 Engine with PostGIS Extension (geometry POINT, SRID 4326) • Prisma ORM Schema • Strict Referential Integrity", 
            fontsize=9.5, color='#94A3B8')

    # Legend Badges in Title Box
    legends = [
        ('PK', 'Primary Key', '#F59E0B'),
        ('FK', 'Foreign Key', '#38BDF8'),
        ('UQ', 'Unique Index', '#A855F7'),
        ('EN', 'Enum Type', '#10B981'),
        ('GIS', 'PostGIS Geometry', '#EC4899')
    ]
    cur_lx = 145
    for tag, name, col in legends:
        ax.text(cur_lx, 142.5, f"[{tag}]", fontsize=8.5, fontweight='bold', color=col)
        ax.text(cur_lx + 5.5, 142.5, name, fontsize=8, color='#CBD5E1')
        cur_lx += 17

    # Save to high-res PNG & SVG
    out_png = 'ERD-Database-Tapak.png'
    out_svg = 'ERD-Database-Tapak.svg'
    plt.tight_layout()
    plt.savefig(out_png, dpi=300, facecolor=fig.get_facecolor(), edgecolor='none', bbox_inches='tight')
    plt.savefig(out_svg, facecolor=fig.get_facecolor(), edgecolor='none', bbox_inches='tight')
    plt.close()
    print(f"ERD images saved: {out_png}, {out_svg}")
    return out_png

# ==========================================
# 2. GENERATE POWERPOINT PRESENTATION (.PPTX)
# ==========================================

def create_presentation(erd_image_path):
    print("Generating PowerPoint presentation (.pptx)...")
    prs = Presentation()
    # 16:9 Widescreen dimensions
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # Theme colors
    COLOR_BG_DARK = RGBColor(11, 15, 25)      # #0B0F19
    COLOR_CARD = RGBColor(21, 29, 47)         # #151D2F
    COLOR_CARD_BORDER = RGBColor(42, 59, 92)  # #2A3B5C
    COLOR_PRIMARY = RGBColor(61, 119, 238)    # #3D77EE
    COLOR_ACCENT = RGBColor(14, 165, 233)     # #0EA5E9
    COLOR_WHITE = RGBColor(255, 255, 255)
    COLOR_MUTED = RGBColor(148, 163, 184)     # #94A3B8
    COLOR_LIGHT_BG = RGBColor(243, 246, 251)  # #F3F6FB
    COLOR_EMERALD = RGBColor(16, 185, 129)

    def set_slide_background(slide, color):
        background = slide.background
        fill = background.fill
        fill.solid()
        fill.fore_color.rgb = color

    def add_header(slide, title_text, category_text="DOKUMENTASI DATABASE SISTEM TAPAK."):
        # Category Pill
        cat_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(8), Inches(0.4))
        tf_cat = cat_box.text_frame
        tf_cat.word_wrap = True
        p_cat = tf_cat.paragraphs[0]
        p_cat.text = category_text.upper()
        p_cat.font.size = Pt(10)
        p_cat.font.bold = True
        p_cat.font.color.rgb = COLOR_PRIMARY
        p_cat.font.name = "Arial"

        # Main Title
        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.7), Inches(11.5), Inches(0.6))
        tf_title = title_box.text_frame
        tf_title.word_wrap = True
        p_title = tf_title.paragraphs[0]
        p_title.text = title_text
        p_title.font.size = Pt(22)
        p_title.font.bold = True
        p_title.font.color.rgb = COLOR_WHITE
        p_title.font.name = "Arial"

        # Bottom subtle separator line
        sep = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(1.4), Inches(11.733), Inches(0.02))
        sep.fill.solid()
        sep.fill.fore_color.rgb = COLOR_CARD_BORDER
        sep.line.color.rgb = COLOR_CARD_BORDER

    def add_card(slide, left, top, width, height, title, subtitle="", bg_color=COLOR_CARD, border_color=COLOR_CARD_BORDER):
        shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
        shape.fill.solid()
        shape.fill.fore_color.rgb = bg_color
        shape.line.color.rgb = border_color
        shape.line.width = Pt(1.5)
        
        # Content box inside card
        tb = slide.shapes.add_textbox(left + Inches(0.2), top + Inches(0.15), width - Inches(0.4), height - Inches(0.3))
        tf = tb.text_frame
        tf.word_wrap = True
        
        if title:
            p_t = tf.paragraphs[0]
            p_t.text = title
            p_t.font.size = Pt(14)
            p_t.font.bold = True
            p_t.font.color.rgb = COLOR_WHITE
            p_t.font.name = "Arial"
            
        if subtitle:
            p_s = tf.add_paragraph()
            p_s.text = subtitle
            p_s.font.size = Pt(10)
            p_s.font.color.rgb = COLOR_MUTED
            p_s.font.name = "Arial"
            p_s.space_after = Pt(10)
            
        return tf

    # -------------------------------------------------------------
    # SLIDE 1: COVER
    # -------------------------------------------------------------
    slide1 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide1, COLOR_BG_DARK)

    # Brand Title Pill
    b_box = slide1.shapes.add_textbox(Inches(1.2), Inches(1.6), Inches(4), Inches(0.4))
    b_p = b_box.text_frame.paragraphs[0]
    b_p.text = "TAPAK. ENTERPRISE ARCHITECTURE"
    b_p.font.size = Pt(12)
    b_p.font.bold = True
    b_p.font.color.rgb = COLOR_PRIMARY
    b_p.font.name = "Arial"

    # Main Big Title
    t_box = slide1.shapes.add_textbox(Inches(1.2), Inches(2.0), Inches(10.5), Inches(2.2))
    tf1 = t_box.text_frame
    tf1.word_wrap = True
    p1 = tf1.paragraphs[0]
    p1.text = "Presentasi Arsitektur Database &"
    p1.font.size = Pt(36)
    p1.font.bold = True
    p1.font.color.rgb = COLOR_WHITE
    p1.font.name = "Arial"
    
    p2 = tf1.add_paragraph()
    p2.text = "Entity Relationship Diagram (ERD)"
    p2.font.size = Pt(36)
    p2.font.bold = True
    p2.font.color.rgb = COLOR_PRIMARY
    p2.font.name = "Arial"

    # Subtitle
    sub_box = slide1.shapes.add_textbox(Inches(1.2), Inches(4.3), Inches(10.5), Inches(1.2))
    tf_sub = sub_box.text_frame
    tf_sub.word_wrap = True
    p_sub = tf_sub.paragraphs[0]
    p_sub.text = "Dokumentasi Lengkap Struktur 6 Tabel Inti, Geospasial PostGIS (SRID 4326), Relasi Referensial Prisma ORM, Integritas Transaksi & Skema Monetisasi Iklan."
    p_sub.font.size = Pt(14)
    p_sub.font.color.rgb = COLOR_MUTED
    p_sub.font.name = "Arial"

    # Key Tech Badges Box
    badges = [
        ("Database Engine", "PostgreSQL 16"),
        ("Spatial Extension", "PostGIS (Geometry Point)"),
        ("Data Layer", "Prisma ORM Client"),
        ("Integritas Data", "ACID & Strict Foreign Keys")
    ]
    cur_x = Inches(1.2)
    for b_title, b_val in badges:
        card = slide1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, cur_x, Inches(5.6), Inches(2.6), Inches(0.9))
        card.fill.solid()
        card.fill.fore_color.rgb = COLOR_CARD
        card.line.color.rgb = COLOR_CARD_BORDER
        
        c_tb = slide1.shapes.add_textbox(cur_x + Inches(0.15), Inches(5.65), Inches(2.3), Inches(0.8))
        c_tf = c_tb.text_frame
        c_tf.word_wrap = True
        c_p1 = c_tf.paragraphs[0]
        c_p1.text = b_title.upper()
        c_p1.font.size = Pt(8.5)
        c_p1.font.color.rgb = COLOR_MUTED
        c_p1.font.name = "Arial"
        
        c_p2 = c_tf.add_paragraph()
        c_p2.text = b_val
        c_p2.font.size = Pt(11)
        c_p2.font.bold = True
        c_p2.font.color.rgb = COLOR_WHITE
        c_p2.font.name = "Arial"
        
        cur_x += Inches(2.8)

    # -------------------------------------------------------------
    # SLIDE 2: OVERVIEW ARSITEKTUR DATABASE
    # -------------------------------------------------------------
    slide2 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide2, COLOR_BG_DARK)
    add_header(slide2, "1. Ikhtisar Ekosistem Database Tapak.")

    cards_data_s2 = [
        ("Database Relasional & Skalabilitas", 
         "PostgreSQL sebagai basis data utama yang menjamin keandalan transaksi (ACID). Seluruh data terdistribusi secara normalisasi (3NF) guna mencegah redundansi.",
         "Fitur: Strict Foreign Keys, Unique Slugs & Indexes"),
        ("Ekstensi Geospasial PostGIS", 
         "Kolom location bertipe PostGIS geometry(Point, 4326) memungkinkan pencarian radius presisi dan pembuatan bounding box (ST_MakeEnvelope & ST_Contains) dalam hitungan milidetik.",
         "Fitur: Kueri spasial secepat O(log N) dengan R-Tree Spatial Index"),
        ("Abstraksi Prisma ORM", 
         "Menyediakan tipe TypeScript aman (type-safe) end-to-end, migrasi skema deklaratif, serta penanganan relasi Cascade dan SetNull secara otomatis.",
         "Fitur: Zero runtime type mismatch antara backend & frontend"),
        ("Multi-Tier Keamanan & Monetisasi", 
         "Mendukung 4 level verifikasi listing (NONE, BRONZE, SILVER, GOLD), kuota paket langganan owner, integrasi payment gateway, dan pemesanan billboard iklan.",
         "Fitur: Audit trail lengkap dengan created_at & updated_at")
    ]

    for idx, (c_t, c_d, c_f) in enumerate(cards_data_s2):
        col = idx % 2
        row = idx // 2
        l = Inches(0.8 + col * 5.95)
        t = Inches(1.7 + row * 2.65)
        w = Inches(5.75)
        h = Inches(2.45)
        
        tf = add_card(slide2, l, t, w, h, c_t, c_d)
        p_feat = tf.add_paragraph()
        p_feat.text = "✓ " + c_f
        p_feat.font.size = Pt(10)
        p_feat.font.bold = True
        p_feat.font.color.rgb = COLOR_PRIMARY
        p_feat.font.name = "Arial"

    # -------------------------------------------------------------
    # SLIDE 3: DIAGRAM ERD LENGKAP (IMAGE EMBEDDED)
    # -------------------------------------------------------------
    slide3 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide3, COLOR_BG_DARK)
    add_header(slide3, "2. Entity Relationship Diagram (ERD) Visual Lengkap")

    # Embed ERD Image
    if os.path.exists(erd_image_path):
        slide3.shapes.add_picture(erd_image_path, Inches(0.8), Inches(1.6), Inches(11.733), Inches(5.4))

    # -------------------------------------------------------------
    # SLIDE 4: TABEL USERS
    # -------------------------------------------------------------
    slide4 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide4, COLOR_BG_DARK)
    add_header(slide4, "3. Tabel `users` — Manajemen Akun & Multi-Role RBAC")

    tf4_l = add_card(slide4, Inches(0.8), Inches(1.7), Inches(5.75), Inches(5.3), 
                     "Fungsi & Peranan Tabel users", 
                     "Menyimpan kredensial autentikasi pengguna, profil, dan hak akses multi-role (USER, AGENT, OWNER, ADMIN).")
    
    bullets_u = [
        ("id (String CUID)", "Primary key unik yang di-generate otomatis."),
        ("email (String, Unique)", "Identitas login unik pengguna terverifikasi."),
        ("role (String)", "Menentukan hak akses: USER (pencari), AGENT (konsultan), OWNER (pemilik), ADMIN (pengelola sistem)."),
        ("is_verified (Boolean)", "Flag status verifikasi email atau identitas fisik."),
        ("password_hash (String?)", "Hash bcrypt aman untuk autentikasi kredensial lokal."),
        ("Relasi Domain", "Menjadi parent kunci asing bagi tabel listings, subscriptions, payments, dan ad_bookings.")
    ]
    for b_title, b_desc in bullets_u:
        p = tf4_l.add_paragraph()
        p.text = f"• {b_title}: {b_desc}"
        p.font.size = Pt(10)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(6)

    # Right Card: Schema Columns Table Representation
    tf4_r = add_card(slide4, Inches(6.8), Inches(1.7), Inches(5.75), Inches(5.3),
                     "Struktur Kolom & Indexing",
                     "Definisi skema Prisma & integritas basis data.")
    
    columns_u = [
        ("id", "String (cuid())", "PRIMARY KEY"),
        ("email", "String", "UNIQUE INDEX"),
        ("name", "String?", "Nama Lengkap Pengguna"),
        ("phone", "String?", "Nomor WhatsApp/Kontak"),
        ("password_hash", "String?", "Enkripsi Kata Sandi"),
        ("role", "String ('USER')", "Default Role Akun"),
        ("is_verified", "Boolean (false)", "Status Verifikasi Akun"),
        ("created_at", "DateTime (now())", "Timestamp Registrasi"),
        ("updated_at", "DateTime (@updatedAt)", "Timestamp Perubahan Profil")
    ]
    for col, ctype, cdesc in columns_u:
        p = tf4_r.add_paragraph()
        p.text = f"▪ {col} ({ctype}) — {cdesc}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_MUTED
        p.font.name = "Arial"
        p.space_after = Pt(4)

    # -------------------------------------------------------------
    # SLIDE 5: TABEL LISTINGS (PART 1)
    # -------------------------------------------------------------
    slide5 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide5, COLOR_BG_DARK)
    add_header(slide5, "4. Tabel `listings` (Bagian 1) — Properti & Finansial")

    tf5_l = add_card(slide5, Inches(0.8), Inches(1.7), Inches(5.75), Inches(5.3),
                     "Entitas Inti Properti & Transparansi Biaya",
                     "Tabel listings adalah entitas terpenting dalam sistem Tapak., menampung seluruh unit hunian sewa dan jual-beli.")

    bullets_l1 = [
        ("title & slug (Unique)", "Judul komersial & URL ramah SEO yang dihasilkan dari judul listing."),
        ("price (Decimal 15,2)", "Harga pokok sewa per bulan/tahun atau harga jual properti."),
        ("deposit (Decimal 15,2?)", "Uang jaminan sewa (security deposit) yang wajib transparan di muka."),
        ("maintenance_fee (Decimal 15,2?)", "Iuran Pengelolaan Lingkungan (IPL) atau biaya pemeliharaan berkala."),
        ("utility_estimate (Decimal 15,2?)", "Estimasi tagihan bulanan air dan listrik bagi calon penyewa."),
        ("transaction_type (Enum)", "DISEWAKAN (sewa berkala) atau DIJUAL (kepemilikan tetap)."),
        ("certificate_type (Enum?)", "Legalitas kepemilikan: SHM, SHGB, HGB, STRATA_TITLE, GIRIK."),
        ("price_status (Enum?)", "Keterangan fleksibilitas harga: NEGO atau NETT.")
    ]
    for b_title, b_desc in bullets_l1:
        p = tf5_l.add_paragraph()
        p.text = f"• {b_title}: {b_desc}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(5)

    tf5_r = add_card(slide5, Inches(6.8), Inches(1.7), Inches(5.75), Inches(5.3),
                     "Spesifikasi Fisik & Fleksibilitas Data",
                     "Struktur penyimpanan karakteristik fisik dan aturan co-broking.")

    bullets_l2 = [
        ("property_type", "Jenis properti: Apartemen, Rumah Tapak, Kost, Ruko, Vila."),
        ("bedrooms & bathrooms", "Jumlah kamar tidur dan kamar mandi dalam unit."),
        ("area_sqm & land_area_sqm", "Luas Bangunan (LB) dan Luas Tanah (LT) dalam meter persegi."),
        ("address, district, city", "Alamat lengkap, kecamatan/area komersial, dan kota administratif."),
        ("specs (JSON)", "Kolom JSON fleksibel untuk menyimpan daya listrik, arah hadap, perabot, dan fasilitas private."),
        ("co_broking_enabled & commission", "Mendukung skema co-broking resmi antar agen properti dengan persentase komisi transparan."),
        ("is_private (Boolean)", "Mode privasi khusus listing eksklusif yang membatasi akses publik.")
    ]
    for b_title, b_desc in bullets_l2:
        p = tf5_r.add_paragraph()
        p.text = f"• {b_title}: {b_desc}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(5)

    # -------------------------------------------------------------
    # SLIDE 6: TABEL LISTINGS (PART 2 - POSTGIS & VERIFIKASI)
    # -------------------------------------------------------------
    slide6 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide6, COLOR_BG_DARK)
    add_header(slide6, "5. Tabel `listings` (Bagian 2) — Geospasial PostGIS & Tier")

    tf6_l = add_card(slide6, Inches(0.8), Inches(1.7), Inches(5.75), Inches(5.3),
                     "Infrastruktur Spasial PostGIS (SRID 4326)",
                     "Mendukung kueri peta interaktif Leaflet/OpenStreetMap dengan performa tinggi.")

    gis_points = [
        ("location: geometry(Point, 4326)", "Format representasi spasial PostGIS berbasis WGS 84 untuk kalkulasi koordinat bola bumi."),
        ("Pencarian Bounding Box Cepat", "Menggunakan ST_MakeEnvelope(minLng, minLat, maxLng, maxLat, 4326) untuk filter viewport peta."),
        ("Hitungan Jarak Presisi", "ST_DistanceSphere menghitung jarak meter asli antara properti dengan fasilitas publik secara real-time."),
        ("Debounce & Anti-Overfetching", "API pencarian peta dibatasi take maksimal dan kueri ter-debounce 400ms sesuai Tapak Rules.")
    ]
    for g_title, g_desc in gis_points:
        p = tf6_l.add_paragraph()
        p.text = f"• {g_title}:\n  {g_desc}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(6)

    tf6_r = add_card(slide6, Inches(6.8), Inches(1.7), Inches(5.75), Inches(5.3),
                     "Tingkatan Verifikasi (VerificationTier)",
                     "Model kepercayaan properti berlapis untuk mencegah penipuan listing.")

    tiers = [
        ("NONE", "Listing standar baru yang belum diverifikasi langsung oleh tim inspeksi Tapak."),
        ("BRONZE", "Verifikasi administratif: Dokumen dasar kepemilikan dan identitas pemilik terkonfirmasi."),
        ("SILVER", "Verifikasi fisik foto 360° dan pengecekan utilitas langsung ke lokasi unit."),
        ("GOLD", "Verifikasi tertinggi: Sertifikat legalitas asli dicek notaris mitra & unit siap huni garansi 100%.")
    ]
    for t_name, t_desc in tiers:
        p = tf6_r.add_paragraph()
        p.text = f"[{t_name}] — {t_desc}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(8)

    # -------------------------------------------------------------
    # SLIDE 7: TABEL NEARBY_AMENITIES
    # -------------------------------------------------------------
    slide7 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide7, COLOR_BG_DARK)
    add_header(slide7, "6. Tabel `nearby_amenities` — Fasilitas Sekitar & POI")

    tf7_l = add_card(slide7, Inches(0.8), Inches(1.7), Inches(5.75), Inches(5.3),
                     "Struktur Fasilitas Sekitar (Radius 1.000 m)",
                     "Menyimpan data Points of Interest (POI) yang terdeteksi otomatis atau terverifikasi di sekitar properti.")

    amenity_fields = [
        ("id (String UUID)", "Identifier unik untuk setiap titik fasilitas sekitar."),
        ("listing_id (Foreign Key)", "Relasi N : 1 ke listings.id. Dilengkapi onDelete: Cascade agar terhapus otomatis jika listing dihapus."),
        ("category (AmenityCategory)", "Kategori fasilitas: TRANSPORT, EDUCATION, HEALTH, WORSHIP, SHOPPING."),
        ("name (String)", "Nama tempat (contoh: Stasiun MRT Blok M, RS Siloam, SMA 70)."),
        ("distance (String)", "Format jarak human-readable (contoh: '250 meter', '1.2 km')."),
        ("duration (String)", "Estimasi durasi tempuh (contoh: '3 menit jalan kaki')."),
        ("latitude & longitude", "Titik koordinat akurat untuk render pin pada peta radius.")
    ]
    for a_t, a_d in amenity_fields:
        p = tf7_l.add_paragraph()
        p.text = f"• {a_t}: {a_d}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(5)

    tf7_r = add_card(slide7, Inches(6.8), Inches(1.7), Inches(5.75), Inches(5.3),
                     "Penggunaan pada Komponen Frontend",
                     "Konsumsi data di komponen NearbyAmenities & ExploreNearbyAmenities.")

    uses_amenity = [
        ("Indeks Spasial Cepat", "Tabel memiliki indeks @@index([listing_id]) dan @@index([category]) untuk pemuatan instan (0ms via cache)."),
        ("Kalkulasi Waktu Jalan Kaki", "Dihitung dengan rumus rata-rata kecepatan pejalan kaki perkotaan: 80 meter / menit."),
        ("Penyajian Memanjang (Row List)", "Ditampilkan dalam deretan kartu horizontal penuh agar nama stasiun/mall tidak terpotong (anti-truncate)."),
        ("Interaksi Klik Pin Peta", "Memungkinkan pengguna mengklik pin peta untuk menyorot kartu fasilitas terkait secara interaktif.")
    ]
    for u_t, u_d in uses_amenity:
        p = tf7_r.add_paragraph()
        p.text = f"✓ {u_t}:\n  {u_d}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(6)

    # -------------------------------------------------------------
    # SLIDE 8: TABEL SUBSCRIPTIONS
    # -------------------------------------------------------------
    slide8 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide8, COLOR_BG_DARK)
    add_header(slide8, "7. Tabel `subscriptions` — Paket Kuota Iklan Owner")

    tf8_l = add_card(slide8, Inches(0.8), Inches(1.7), Inches(5.75), Inches(5.3),
                     "Model Bisnis Langganan & Kuota Listing",
                     "Mengatur alokasi publikasi properti bagi pemilik hunian atau agen real estate profesional.")

    subs_points = [
        ("id (String CUID)", "Identifier paket langganan aktif."),
        ("user_id (Foreign Key)", "Relasi N : 1 ke users.id (onDelete: Cascade)."),
        ("package_name (String)", "Tingkatan paket: Starter (5 unit), Pro (20 unit), Enterprise (Unlimited)."),
        ("quota_total & quota_used", "Jumlah kuota listing yang dibeli vs kuota yang telah digunakan saat mempublikasikan properti."),
        ("start_date & end_date", "Periode masa aktif paket (biasanya 30 hari hingga 365 hari)."),
        ("is_active (Boolean)", "Status validitas paket saat pengecekan kuota penerbitan listing baru.")
    ]
    for s_t, s_d in subs_points:
        p = tf8_l.add_paragraph()
        p.text = f"• {s_t}: {s_d}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(6)

    tf8_r = add_card(slide8, Inches(6.8), Inches(1.7), Inches(5.75), Inches(5.3),
                     "Logika Validasi Kuota Listing Backend",
                     "Alur kontrol akses saat owner menerbitkan listing baru.")

    subs_logic = [
        ("Pengecekan Kuota Otomatis", "Sebelum menyimpan listing baru, sistem memvalidasi quota_used < quota_total pada paket is_active = true."),
        ("Increment Atomik", "Setiap publikasi listing yang disetujui akan menaikkan quota_used secara atomik guna mencegah race conditions."),
        ("Penonaktifan Otomatis", "Cron job berkala memeriksa end_date < NOW(); paket yang kedaluwarsa otomatis beralih menjadi is_active = false."),
        ("Relasi ke Pembayaran", "Satu paket subscription dapat memiliki riwayat transaksi di tabel payments.")
    ]
    for sl_t, sl_d in subs_logic:
        p = tf8_r.add_paragraph()
        p.text = f"✓ {sl_t}:\n  {sl_d}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(6)

    # -------------------------------------------------------------
    # SLIDE 9: TABEL PAYMENTS
    # -------------------------------------------------------------
    slide9 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide9, COLOR_BG_DARK)
    add_header(slide9, "8. Tabel `payments` — Manajemen Transaksi & Gateway")

    tf9_l = add_card(slide9, Inches(0.8), Inches(1.7), Inches(5.75), Inches(5.3),
                     "Pencatatan Pembayaran & Settlement",
                     "Menyimpan seluruh jejak audit transaksi pembayaran paket iklan atau pemesanan banner.")

    pay_fields = [
        ("id & order_id (Unique)", "Kode pesanan unik untuk rekonsiliasi gateway (contoh: 'TPK-INV-202610-091')."),
        ("user_id & subscription_id", "Kunci asing ke pemilik akun dan paket langganan yang dibeli."),
        ("amount (Decimal 15,2)", "Nominal tagihan resmi dalam Rupiah (akurasi sen)."),
        ("payment_method (String)", "Kanal bayar: QRIS, VA_BCA, VA_MANDIRI, VA_BRI, GOPAY, SHOPEEPAY."),
        ("reference_no (String?)", "Nomor referensi eksternal dari payment gateway (NICEPAY/Midtrans)."),
        ("qr_content & va_number", "Payload QR code dinamis atau nomor Virtual Account untuk pembayaran."),
        ("status (PaymentStatus)", "Status transaksi: PENDING, SETTLED, EXPIRED, FAILED.")
    ]
    for p_t, p_d in pay_fields:
        p = tf9_l.add_paragraph()
        p.text = f"• {p_t}: {p_d}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(5)

    tf9_r = add_card(slide9, Inches(6.8), Inches(1.7), Inches(5.75), Inches(5.3),
                     "Webhook & Keamanan Pembayaran",
                     "Prosedur verifikasi integritas data transaksi.")

    pay_sec = [
        ("Verifikasi Signature Webhook", "Setiap notifikasi perubahan status dari gateway diverifikasi menggunakan hashing HMAC SHA-256."),
        ("Idempotent Settlement", "Menangani retry webhook berulang tanpa terjadi penggandaan penambahan kuota langganan."),
        ("Indeks Status Transaksi", "Dilengkapi @@index([status]) dan @@index([user_id]) untuk mempercepat pelaporan keuangan admin."),
        ("Pencadangan SetNull", "Jika subscription dihapus, histori transaksi payments tetap tersimpan aman (onDelete: SetNull).")
    ]
    for ps_t, ps_d in pay_sec:
        p = tf9_r.add_paragraph()
        p.text = f"✓ {ps_t}:\n  {ps_d}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(6)

    # -------------------------------------------------------------
    # SLIDE 10: TABEL AD_BOOKINGS
    # -------------------------------------------------------------
    slide10 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide10, COLOR_BG_DARK)
    add_header(slide10, "9. Tabel `ad_bookings` — Pemesanan Slot Iklan Banner")

    tf10_l = add_card(slide10, Inches(0.8), Inches(1.7), Inches(5.75), Inches(5.3),
                      "Monetisasi Banner & Billboard Tapak.",
                      "Mengelola pemesanan slot iklan banner berbayar khusus dari developer, bank mitra, dan pemilik properti premium.")

    ad_fields = [
        ("id (String CUID)", "Identifier pemesanan slot iklan."),
        ("slot_type (String)", "Lokasi penayangan: BILLBOARD_HOME (banner beranda atas) atau PROMO_POPUP (modal promosi)."),
        ("user_id & owner_email", "Akun pengiklan pemesan banner."),
        ("title, tag, subtitle", "Konten teks promosi yang tampil pada banner."),
        ("image_url & target_url", "Asset gambar poster iklan dan tautan tujuan klik (landing page / listing)."),
        ("cta_text (String)", "Label tombol aksi (default: 'Lihat Unit', 'Pelajari Program')."),
        ("start_date & end_date", "Rentang waktu penayangan iklan (7 hari, 14 hari, atau 30 hari)."),
        ("amount_paid & status", "Nominal biaya sewa slot dan status moderasi: PENDING, APPROVED, REJECTED, EXPIRED.")
    ]
    for a_t, a_d in ad_fields:
        p = tf10_l.add_paragraph()
        p.text = f"• {a_t}: {a_d}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(4)

    tf10_r = add_card(slide10, Inches(6.8), Inches(1.7), Inches(5.75), Inches(5.3),
                      "Alur Moderasi & Rotasi Tayang",
                      "Mekanisme penayangan iklan pada portal.")

    ad_flow = [
        ("Pengajuan Iklan oleh Pengiklan", "Pengiklan mengunggah materi visual 16:9, teks penawaran, dan target link melalui halaman paket iklan."),
        ("Moderasi Admin", "Admin meninjau kepatuhan materi iklan (bebas klaim palsu dan format visual sesuai standar brand)."),
        ("Penayangan Otomatis", "Sistem hanya menampilkan banner dengan status = 'APPROVED', is_active = true, dan NOW() di antara start_date & end_date."),
        ("Rotasi Multi-Slot", "Jika terdapat beberapa iklan aktif, komponen HomeBillboardBanner melakukan rotasi berganti-ganti secara berkala.")
    ]
    for af_t, af_d in ad_flow:
        p = tf10_r.add_paragraph()
        p.text = f"✓ {af_t}:\n  {af_d}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(6)

    # -------------------------------------------------------------
    # SLIDE 11: ENUM & INTEGRITAS DATA
    # -------------------------------------------------------------
    slide11 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide11, COLOR_BG_DARK)
    add_header(slide11, "10. Tipe Data Enum & Integritas Relasional")

    enums_list = [
        ("VerificationTier", "NONE, BRONZE, SILVER, GOLD", "Tingkat verifikasi fisik & legalitas listing properti."),
        ("TransactionType", "DISEWAKAN, DIJUAL", "Klasifikasi model transaksi pasar properti."),
        ("CertificateType", "SHM, SHGB, HGB, STRATA_TITLE, GIRIK, BELUM_BERSERTIFIKAT", "Legalitas alas hak kepemilikan tanah dan bangunan."),
        ("PriceStatus", "NEGO, NETT", "Status fleksibilitas penawaran harga pada transaksi jual."),
        ("AmenityCategory", "TRANSPORT, EDUCATION, HEALTH, WORSHIP, SHOPPING", "Klasifikasi fasilitas umum sekitar dalam radius 1.000m."),
        ("PaymentStatus", "PENDING, SETTLED, EXPIRED, FAILED", "Siklus hidup status pembayaran gateway.")
    ]

    tf11_l = add_card(slide11, Inches(0.8), Inches(1.7), Inches(5.75), Inches(5.3),
                      "6 Enum PostgreSQL Standar Tapak.",
                      "Menjamin integritas data pada level database engine.")
    for e_name, e_vals, e_desc in enums_list:
        p = tf11_l.add_paragraph()
        p.text = f"• {e_name}: {e_vals}\n  ({e_desc})"
        p.font.size = Pt(8.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(4)

    tf11_r = add_card(slide11, Inches(6.8), Inches(1.7), Inches(5.75), Inches(5.3),
                      "Aturan Integritas Relasional (Foreign Keys)",
                      "Konfigurasi onDelete pada Prisma schema.")

    rules = [
        ("users -> listings", "onDelete: SetNull. Jika akun owner dinonaktifkan, data listing tidak langsung lenyap melainkan owner_id disetel null."),
        ("listings -> nearby_amenities", "onDelete: Cascade. Fasilitas sekitar terikat mati pada listing; jika listing dihapus, POI ikut dibersihkan otomatis."),
        ("users -> subscriptions", "onDelete: Cascade. Paket langganan melekat penuh pada entitas pengguna."),
        ("users -> payments", "onDelete: Cascade. Jejak audit transaksi terkait akun pemilik."),
        ("subscriptions -> payments", "onDelete: SetNull. Riwayat penerimaan pembayaran tetap terjaga meskipun paket langganan lama diarsipkan.")
    ]
    for r_t, r_d in rules:
        p = tf11_r.add_paragraph()
        p.text = f"✓ {r_t}:\n  {r_d}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(6)

    # -------------------------------------------------------------
    # SLIDE 12: KUERI SPASIAL & OPTIMASI PERFORMA
    # -------------------------------------------------------------
    slide12 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide12, COLOR_BG_DARK)
    add_header(slide12, "11. Optimasi Performa & Kueri Geospasial PostGIS")

    tf12_l = add_card(slide12, Inches(0.8), Inches(1.7), Inches(5.75), Inches(5.3),
                      "Implementasi Kueri Spasial PostGIS",
                      "Sesuai Sistem Direktif Tapak Rules bagian 2 & 5.")

    sql_code = (
        "-- Kueri Bounding Box Peta Interaktif Tapak.\n"
        "SELECT id, title, price, verification_tier, latitude, longitude\n"
        "FROM listings\n"
        "WHERE approval_status = 'APPROVED'\n"
        "  AND is_available = true\n"
        "  AND ST_Contains(\n"
        "        ST_MakeEnvelope(minLng, minLat, maxLng, maxLat, 4326),\n"
        "        location\n"
        "      )\n"
        "LIMIT 100;\n\n"
        "-- Kueri Fasilitas POI dalam Radius 1.000 Meter\n"
        "SELECT name, category, ST_DistanceSphere(location, ST_MakePoint(lng, lat)) AS meters\n"
        "FROM nearby_amenities\n"
        "WHERE ST_DistanceSphere(location, ST_MakePoint(lng, lat)) <= 1000\n"
        "ORDER BY meters ASC;"
    )
    p_code = tf12_l.add_paragraph()
    p_code.text = sql_code
    p_code.font.size = Pt(8.5)
    p_code.font.name = "Courier New"
    p_code.font.color.rgb = RGBColor(147, 197, 253)

    tf12_r = add_card(slide12, Inches(6.8), Inches(1.7), Inches(5.75), Inches(5.3),
                      "Strategi Indeks & Efisiensi Beban Database",
                      "Menghindari bottleneck pada ribuan kunjungan harian.")

    perf_points = [
        ("No 'SELECT *' / Over-fetching", "Kueri peta hanya mengambil kolom vital (id, title, price, tier, lat, lng). Kolom deskripsi panjang tidak ditarik saat render pin."),
        ("Debouncing 400ms pada Event Peta", "Perpindahan peta (onPan, onZoom) tidak langsung memicu database query, melainkan menunggu jeda minimal 400ms."),
        ("Composite Indexing", "Indeks majemuk @@index([approval_status, is_available]) dan @@index([city, district]) mempercepat filter tanpa full-table scan."),
        ("Client-Side Memory Caching", "Data fasilitas sekitar disimpan dalam client cache Map() untuk respon instan 0ms saat navigasi antar unit.")
    ]
    for pp_t, pp_d in perf_points:
        p = tf12_r.add_paragraph()
        p.text = f"✓ {pp_t}:\n  {pp_d}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(6)

    # -------------------------------------------------------------
    # SLIDE 13: KESIMPULAN & PENUTUP
    # -------------------------------------------------------------
    slide13 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide13, COLOR_BG_DARK)
    add_header(slide13, "12. Kesimpulan Arsitektur Database Tapak.")

    tf13 = add_card(slide13, Inches(0.8), Inches(1.7), Inches(11.733), Inches(5.3),
                    "Ringkasan Keunggulan Skema Database",
                    "Ekosistem data yang siap untuk skala enterprise nasional.")

    conclusions = [
        ("Ketepatan Spasial Berstandar Global", "Pemanfaatan PostGIS SRID 4326 memberikan keunggulan komparatif mutlak dibanding portal properti konvensional yang hanya memakai koordinat flat."),
        ("Transparansi Biaya & Perlindungan Konsumen", "Struktur field maintenance_fee (IPL), utility_estimate, dan deposit menjamin tidak ada biaya siluman bagi pencari sewa."),
        ("Integritas Transaksi & Monetisasi Teruji", "Pemisahan rapi antara model paket langganan (subscriptions), transaksi (payments), dan banner iklan (ad_bookings) memudahkan audit kepatuhan finansial."),
        ("Kesiapan Skalabilitas Tinggi", "Prisma Client dengan connection pooling dan indeks komposit siap melayani jutaan kueri pencarian properti di seluruh Indonesia.")
    ]
    for c_h, c_b in conclusions:
        p = tf13.add_paragraph()
        p.text = f"★ {c_h}\n   {c_b}"
        p.font.size = Pt(11)
        p.font.color.rgb = COLOR_WHITE
        p.font.name = "Arial"
        p.space_after = Pt(12)

    # Save Presentation
    out_pptx = 'Presentasi-Database-Tapak.pptx'
    prs.save(out_pptx)
    print(f"Presentation saved successfully: {out_pptx}")
    return out_pptx

# ==========================================
# 3. GENERATE INTERACTIVE HTML ERD VIEWER
# ==========================================

def create_interactive_html():
    html_content = """<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Diagram ERD & Dokumentasi Database — Tapak.</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0B0F19; color: #F1F5F9; padding: 24px; }
    .header { max-width: 1400px; margin: 0 auto 24px auto; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #1E293B; padding-bottom: 16px; }
    .brand { font-size: 24px; font-weight: 800; color: #3D77EE; }
    .title { font-size: 18px; font-weight: 700; color: #FFFFFF; }
    .btn-download { display: inline-flex; align-items: center; gap: 8px; background: #3D77EE; color: white; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 13px; transition: background 0.2s; }
    .btn-download:hover { background: #2B55AB; }
    .container { max-width: 1400px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }
    .diagram-card { background: #151D2F; border: 1px solid #2A3B5C; border-radius: 16px; padding: 20px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
    .diagram-img { width: 100%; height: auto; border-radius: 8px; display: block; }
    .tables-grid { display: grid; grid-cols: 1; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 16px; }
    .tbl-card { background: #151D2F; border: 1px solid #2A3B5C; border-radius: 12px; padding: 16px; }
    .tbl-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #2A3B5C; padding-bottom: 8px; margin-bottom: 12px; }
    .tbl-name { font-size: 16px; font-weight: 700; color: #38BDF8; font-family: monospace; }
    .tbl-badge { font-size: 11px; font-weight: 700; background: #1E293B; color: #94A3B8; padding: 3px 8px; border-radius: 4px; }
    .field-row { display: flex; justify-content: space-between; font-size: 12px; padding: 4px 0; border-bottom: 1px dashed #1E293B; }
    .field-name { font-family: monospace; color: #FFFFFF; font-weight: 600; }
    .field-type { color: #94A3B8; font-family: monospace; }
    .pk { color: #F59E0B; font-weight: 700; margin-right: 6px; }
    .fk { color: #38BDF8; font-weight: 700; margin-right: 6px; }
    .en { color: #10B981; font-weight: 700; margin-right: 6px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Tapak.</div>
      <div class="title">Dokumentasi Arsitektur Database & Diagram Relasi (ERD)</div>
    </div>
    <div style="display: flex; gap: 12px;">
      <a href="Presentasi-Database-Tapak.pptx" download class="btn-download">📥 Download File PPTX Presentasi</a>
      <a href="ERD-Database-Tapak.png" download class="btn-download" style="background: #1E293B; border: 1px solid #3D77EE;">🖼 Download Gambar ERD (PNG HD)</a>
    </div>
  </div>

  <div class="container">
    <div class="diagram-card">
      <h3 style="margin-bottom: 12px; font-size: 16px; color: #38BDF8;">Peta Visual Entity Relationship Diagram (ERD)</h3>
      <a href="ERD-Database-Tapak.png" target="_blank" title="Klik untuk memperbesar gambar">
        <img src="ERD-Database-Tapak.png" alt="ERD Database Tapak" class="diagram-img" />
      </a>
      <p style="font-size: 12px; color: #94A3B8; margin-top: 10px;">Tips: Klik gambar di atas untuk membuka dalam ukuran penuh / zoom resolusi tinggi.</p>
    </div>

    <h2 style="font-size: 20px; font-weight: 700; margin-top: 12px;">Daftar Tabel & Struktur Kolom Database (Prisma + PostgreSQL)</h2>
    
    <div class="tables-grid">
      <!-- users -->
      <div class="tbl-card">
        <div class="tbl-header">
          <span class="tbl-name">users</span>
          <span class="tbl-badge">Autentikasi & Akun</span>
        </div>
        <div class="field-row"><span class="field-name"><span class="pk">PK</span>id</span><span class="field-type">String (cuid)</span></div>
        <div class="field-row"><span class="field-name">email</span><span class="field-type">String (UNIQUE)</span></div>
        <div class="field-row"><span class="field-name">name, phone</span><span class="field-type">String?</span></div>
        <div class="field-row"><span class="field-name">password_hash</span><span class="field-type">String? (bcrypt)</span></div>
        <div class="field-row"><span class="field-name">role</span><span class="field-type">String ("USER")</span></div>
        <div class="field-row"><span class="field-name">is_verified</span><span class="field-type">Boolean (false)</span></div>
        <div class="field-row"><span class="field-name">created_at, updated_at</span><span class="field-type">DateTime</span></div>
      </div>

      <!-- listings -->
      <div class="tbl-card">
        <div class="tbl-header">
          <span class="tbl-name">listings</span>
          <span class="tbl-badge">Properti & PostGIS</span>
        </div>
        <div class="field-row"><span class="field-name"><span class="pk">PK</span>id</span><span class="field-type">String (cuid)</span></div>
        <div class="field-row"><span class="field-name">slug</span><span class="field-type">String (UNIQUE)</span></div>
        <div class="field-row"><span class="field-name"><span class="fk">FK</span>owner_id</span><span class="field-type">String? -> users.id</span></div>
        <div class="field-row"><span class="field-name">title, description</span><span class="field-type">String</span></div>
        <div class="field-row"><span class="field-name">price, deposit</span><span class="field-type">Decimal(15,2)</span></div>
        <div class="field-row"><span class="field-name">maintenance_fee (IPL)</span><span class="field-type">Decimal(15,2)?</span></div>
        <div class="field-row"><span class="field-name">utility_estimate</span><span class="field-type">Decimal(15,2)?</span></div>
        <div class="field-row"><span class="field-name"><span class="en">EN</span>verification_tier</span><span class="field-type">VerificationTier</span></div>
        <div class="field-row"><span class="field-name"><span class="en">EN</span>transaction_type</span><span class="field-type">TransactionType</span></div>
        <div class="field-row"><span class="field-name">latitude, longitude</span><span class="field-type">Float</span></div>
        <div class="field-row"><span class="field-name" style="color: #EC4899;">location (PostGIS)</span><span class="field-type">geometry(Point, 4326)</span></div>
        <div class="field-row"><span class="field-name">approval_status, is_available</span><span class="field-type">String, Boolean</span></div>
      </div>

      <!-- nearby_amenities -->
      <div class="tbl-card">
        <div class="tbl-header">
          <span class="tbl-name">nearby_amenities</span>
          <span class="tbl-badge">Fasilitas POI (Radius 1km)</span>
        </div>
        <div class="field-row"><span class="field-name"><span class="pk">PK</span>id</span><span class="field-type">String (uuid)</span></div>
        <div class="field-row"><span class="field-name"><span class="fk">FK</span>listing_id</span><span class="field-type">String -> listings.id</span></div>
        <div class="field-row"><span class="field-name"><span class="en">EN</span>category</span><span class="field-type">AmenityCategory</span></div>
        <div class="field-row"><span class="field-name">name, distance, duration</span><span class="field-type">String</span></div>
        <div class="field-row"><span class="field-name">latitude, longitude</span><span class="field-type">Float</span></div>
      </div>

      <!-- subscriptions -->
      <div class="tbl-card">
        <div class="tbl-header">
          <span class="tbl-name">subscriptions</span>
          <span class="tbl-badge">Paket Kuota Iklan</span>
        </div>
        <div class="field-row"><span class="field-name"><span class="pk">PK</span>id</span><span class="field-type">String (cuid)</span></div>
        <div class="field-row"><span class="field-name"><span class="fk">FK</span>user_id</span><span class="field-type">String? -> users.id</span></div>
        <div class="field-row"><span class="field-name">package_name</span><span class="field-type">String</span></div>
        <div class="field-row"><span class="field-name">quota_total, quota_used</span><span class="field-type">Int</span></div>
        <div class="field-row"><span class="field-name">start_date, end_date</span><span class="field-type">DateTime</span></div>
        <div class="field-row"><span class="field-name">is_active</span><span class="field-type">Boolean (true)</span></div>
      </div>

      <!-- payments -->
      <div class="tbl-card">
        <div class="tbl-header">
          <span class="tbl-name">payments</span>
          <span class="tbl-badge">Transaksi Gateway</span>
        </div>
        <div class="field-row"><span class="field-name"><span class="pk">PK</span>id</span><span class="field-type">String (cuid)</span></div>
        <div class="field-row"><span class="field-name">order_id</span><span class="field-type">String (UNIQUE)</span></div>
        <div class="field-row"><span class="field-name"><span class="fk">FK</span>user_id</span><span class="field-type">String? -> users.id</span></div>
        <div class="field-row"><span class="field-name"><span class="fk">FK</span>subscription_id</span><span class="field-type">String? -> sub.id</span></div>
        <div class="field-row"><span class="field-name">amount</span><span class="field-type">Decimal(15,2)</span></div>
        <div class="field-row"><span class="field-name">payment_method</span><span class="field-type">String (QRIS, VA)</span></div>
        <div class="field-row"><span class="field-name"><span class="en">EN</span>status</span><span class="field-type">PaymentStatus</span></div>
      </div>

      <!-- ad_bookings -->
      <div class="tbl-card">
        <div class="tbl-header">
          <span class="tbl-name">ad_bookings</span>
          <span class="tbl-badge">Slot Iklan Banner</span>
        </div>
        <div class="field-row"><span class="field-name"><span class="pk">PK</span>id</span><span class="field-type">String (cuid)</span></div>
        <div class="field-row"><span class="field-name"><span class="fk">FK</span>user_id</span><span class="field-type">String? -> users.id</span></div>
        <div class="field-row"><span class="field-name">slot_type</span><span class="field-type">String (BILLBOARD)</span></div>
        <div class="field-row"><span class="field-name">title, subtitle, tag</span><span class="field-type">String</span></div>
        <div class="field-row"><span class="field-name">image_url, target_url</span><span class="field-type">String</span></div>
        <div class="field-row"><span class="field-name">start_date, end_date</span><span class="field-type">DateTime</span></div>
        <div class="field-row"><span class="field-name">amount_paid, status</span><span class="field-type">Decimal, String</span></div>
      </div>
    </div>
  </div>
</body>
</html>
"""
    out_html = 'erd-diagram.html'
    with open(out_html, 'w', encoding='utf-8') as f:
        f.write(html_content)
    print(f"Interactive HTML saved: {out_html}")
    return out_html

# ==========================================
# MAIN EXECUTION
# ==========================================
if __name__ == '__main__':
    erd_png = generate_erd_image()
    pptx_file = create_presentation(erd_png)
    html_file = create_interactive_html()

    # Copy files to frontend/public so user can also access/download via browser
    import shutil
    public_dir = os.path.join('frontend', 'public')
    if os.path.exists(public_dir):
        shutil.copy(erd_png, os.path.join(public_dir, erd_png))
        shutil.copy('ERD-Database-Tapak.svg', os.path.join(public_dir, 'ERD-Database-Tapak.svg'))
        shutil.copy(pptx_file, os.path.join(public_dir, pptx_file))
        shutil.copy(html_file, os.path.join(public_dir, html_file))
        print("All assets copied to frontend/public/ for browser download access!")

    print("ALL ARTIFACTS GENERATED SUCCESSFULLY!")
