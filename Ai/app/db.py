import psycopg2
from psycopg2.extras import RealDictCursor
from typing import List, Dict, Any
from app.config import settings

def get_db_connection():
    return psycopg2.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        dbname=settings.DB_NAME,
        user=settings.DB_USER,
        password=settings.DB_PASSWORD,
        sslmode=settings.DB_SSLMODE
    )

def fetch_rooms_data() -> List[Dict[str, Any]]:
    """Fetch rooms and rental post details directly from Postgres."""
    query = """
    SELECT 
        r."Id" as room_id,
        r.room_name,
        r."Title" as room_title,
        r."Description" as room_description,
        r.room_type,
        r."Price" as price,
        r.size_m2,
        r.max_occupants,
        r."Status" as room_status,
        rt."Id" as rental_id,
        rt."Title" as rental_title,
        rt."Description" as rental_description,
        loc."Address" as address,
        loc."District" as district,
        loc."City" as city,
        loc.latitude,
        loc.longitude,
        u.full_name as landlord_name,
        u."Phone" as landlord_phone,
        u."Email" as landlord_email,
        COALESCE(
            (SELECT string_agg(a."Name", ', ') 
             FROM room_amenities ra 
             JOIN amenities a ON ra.amenity_id = a."Id" 
             WHERE ra.room_id = r."Id"), ''
        ) as amenities,
        COALESCE(
            (SELECT ri.image_url 
             FROM room_images ri 
             WHERE ri.room_id = r."Id" 
             ORDER BY ri.is_primary DESC 
             LIMIT 1), ''
        ) as image_url
    FROM rooms r
    JOIN rentals rt ON r.rental_id = rt."Id"
    LEFT JOIN locations loc ON rt.location_id = loc."Id"
    LEFT JOIN users u ON rt.owner_id = u."Id"
    WHERE r."Status" != 'DELETED'
    ORDER BY r.created_at DESC;
    """
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(query)
        rows = cur.fetchall()
        cur.close()
        conn.close()
        return [dict(r) for r in rows]
    except Exception as e:
        print(f"[DB Error] fetch_rooms_data: {e}")
        return []

def fetch_roommates_data() -> List[Dict[str, Any]]:
    """Fetch roommate searching profiles."""
    query = """
    SELECT 
        u."Id" as user_id,
        u.full_name,
        u."Gender" as gender,
        u."Phone" as phone,
        u."Email" as email,
        lp."Smoking" as smoking,
        lp."Drinking" as drinking,
        lp.pets_allowed,
        lp.work_from_home,
        lp."Cleanliness" as cleanliness,
        lp.sleep_schedule,
        lp.personality_type,
        lp.occupation_type,
        up.budget_min,
        up.budget_max,
        up.preferred_gender,
        up.room_type,
        COALESCE(
            (SELECT string_agg(d."District", ', ') 
             FROM user_preference_districts d 
             WHERE d.preference_id = up."Id"), ''
        ) as preferred_districts
    FROM users u
    JOIN lifestyle_profiles lp ON u."Id" = lp.user_id
    JOIN user_preferences up ON u."Id" = up.user_id
    LIMIT 20;
    """
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(query)
        rows = cur.fetchall()
        cur.close()
        conn.close()
        return [dict(r) for r in rows]
    except Exception as e:
        print(f"[DB Error] fetch_roommates_data: {e}")
        return []
