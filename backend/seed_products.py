"""Idempotent product catalog seeder for ShopStream PostgreSQL database.

Inserts missing electronics products across target categories without modifying
or deleting existing products, product IDs, or order records.

Usage:
    python seed_products.py --dry-run
    python seed_products.py
"""

import argparse
import sys

from sqlalchemy.exc import SQLAlchemyError

from database import SessionLocal
from models import Product


SEED_PRODUCTS = [
    # Laptops (5)
    {
        "name": "ASUS TUF Gaming F15",
        "category": "Laptops",
        "price": 74990.0,
        "stock": 12,
        "description": (
            "15.6-inch FHD 144Hz gaming laptop with Intel Core i7, 16GB RAM, "
            "512GB NVMe SSD, and dedicated NVIDIA GeForce RTX graphics."
        ),
    },
    {
        "name": "Lenovo LOQ Gaming Laptop",
        "category": "Laptops",
        "price": 71490.0,
        "stock": 10,
        "description": (
            "15.6-inch performance gaming laptop featuring AMD Ryzen 7 processor, "
            "16GB DDR5 memory, 512GB SSD, and dual-fan thermal cooling."
        ),
    },
    {
        "name": "HP Pavilion 15",
        "category": "Laptops",
        "price": 56990.0,
        "stock": 18,
        "description": (
            "Everyday thin-and-light 15.6-inch Full HD laptop with Intel Core i5, "
            "16GB RAM, 512GB SSD, and backlit keyboard."
        ),
    },
    {
        "name": "Dell Inspiron 14",
        "category": "Laptops",
        "price": 52990.0,
        "stock": 14,
        "description": (
            "Compact 14-inch FHD+ productivity laptop built with aluminum top cover, "
            "16GB RAM, 512GB NVMe SSD, and fast USB-C charging."
        ),
    },
    {
        "name": "Acer Nitro V",
        "category": "Laptops",
        "price": 66990.0,
        "stock": 9,
        "description": (
            "15.6-inch 144Hz IPS gaming laptop powered by Intel Core i5, "
            "16GB DDR5 RAM, 512GB PCIe Gen 4 SSD, and Thunderbolt 4."
        ),
    },
    # Smartphones (4)
    {
        "name": "Samsung Galaxy S24 FE",
        "category": "Smartphones",
        "price": 59999.0,
        "stock": 20,
        "description": (
            "6.7-inch Dynamic AMOLED 2X 120Hz smartphone with Galaxy AI features, "
            "50MP triple camera system, and IP68 water resistance."
        ),
    },
    {
        "name": "Apple iPhone 15",
        "category": "Smartphones",
        "price": 69900.0,
        "stock": 15,
        "description": (
            "6.1-inch Super Retina XDR OLED smartphone with Dynamic Island, "
            "A16 Bionic chip, 48MP main camera, and USB-C connectivity."
        ),
    },
    {
        "name": "OnePlus 12R",
        "category": "Smartphones",
        "price": 39999.0,
        "stock": 22,
        "description": (
            "6.78-inch 120Hz LTPO AMOLED smartphone powered by Snapdragon 8 Gen 2, "
            "5500mAh battery, and 100W fast charging."
        ),
    },
    {
        "name": "Google Pixel 8a",
        "category": "Smartphones",
        "price": 47999.0,
        "stock": 16,
        "description": (
            "6.1-inch Actua OLED 120Hz smartphone with Google Tensor G3, "
            "64MP dual camera, and long-term security updates."
        ),
    },
    # Gaming Accessories (4)
    {
        "name": "Logitech G502 Gaming Mouse",
        "category": "Gaming Accessories",
        "price": 4495.0,
        "stock": 25,
        "description": (
            "High-precision wired gaming mouse featuring HERO 25K optical sensor, "
            "11 programmable buttons, and adjustable weight tuning."
        ),
    },
    {
        "name": "Razer DeathAdder Essential",
        "category": "Gaming Accessories",
        "price": 1499.0,
        "stock": 35,
        "description": (
            "Ergonomic wired gaming mouse with 6,400 DPI optical sensor, "
            "mechanical switches, and rubberized side grips."
        ),
    },
    {
        "name": "Logitech G Pro Keyboard",
        "category": "Gaming Accessories",
        "price": 10995.0,
        "stock": 14,
        "description": (
            "Tenkeyless tournament-grade mechanical gaming keyboard with tactile "
            "switches, detachable USB cable, and programmable RGB lighting."
        ),
    },
    {
        "name": "Redragon K552 Mechanical Keyboard",
        "category": "Gaming Accessories",
        "price": 2899.0,
        "stock": 28,
        "description": (
            "Compact 87-key tenkeyless mechanical gaming keyboard with dust-proof "
            "tactile switches and durable metal top plate."
        ),
    },
    # Headphones (3)
    {
        "name": "Sony WH-1000XM5",
        "category": "Headphones",
        "price": 29990.0,
        "stock": 11,
        "description": (
            "Flagship wireless over-ear headphones with multi-microphone active "
            "noise cancellation, 30-hour battery life, and multipoint Bluetooth."
        ),
    },
    {
        "name": "JBL Tune 770NC",
        "category": "Headphones",
        "price": 5999.0,
        "stock": 24,
        "description": (
            "Lightweight wireless over-ear headphones with adaptive noise "
            "cancelling, Pure Bass sound, and up to 70 hours of playback."
        ),
    },
    {
        "name": "HyperX Cloud II",
        "category": "Headphones",
        "price": 6990.0,
        "stock": 19,
        "description": (
            "Over-ear gaming headset with memory foam ear cushions, detachable "
            "noise-cancelling microphone, and virtual 7.1 surround sound."
        ),
    },
    # Monitors (3)
    {
        "name": "LG UltraGear 27-inch",
        "category": "Monitors",
        "price": 21999.0,
        "stock": 10,
        "description": (
            "27-inch QHD IPS gaming monitor with 165Hz refresh rate, 1ms response "
            "time, HDR10 support, and ergonomic height-adjustable stand."
        ),
    },
    {
        "name": "Samsung Odyssey G5",
        "category": "Monitors",
        "price": 19499.0,
        "stock": 8,
        "description": (
            "27-inch 1000R curved QHD gaming monitor with 165Hz refresh rate, "
            "1ms MPRT response, and AMD FreeSync support."
        ),
    },
    {
        "name": "Acer Nitro VG240Y",
        "category": "Monitors",
        "price": 10999.0,
        "stock": 15,
        "description": (
            "23.8-inch Full HD IPS gaming monitor featuring 180Hz refresh rate, "
            "1ms VRB response time, and zero-frame bezel design."
        ),
    },
    # Computer Components (4)
    {
        "name": "NVIDIA RTX 4060 Graphics Card",
        "category": "Computer Components",
        "price": 28999.0,
        "stock": 7,
        "description": (
            "8GB GDDR6 Ada Lovelace desktop GPU with DLSS 3 frame generation, "
            "hardware ray tracing, and dual-fan cooling shroud."
        ),
    },
    {
        "name": "AMD Ryzen 5 7600 Processor",
        "category": "Computer Components",
        "price": 18499.0,
        "stock": 13,
        "description": (
            "6-core, 12-thread AM5 desktop CPU with up to 5.1 GHz boost clock, "
            "integrated Radeon graphics, and Wraith Stealth cooler."
        ),
    },
    {
        "name": "Corsair Vengeance DDR5 RAM",
        "category": "Computer Components",
        "price": 9499.0,
        "stock": 20,
        "description": (
            "32GB (2x16GB) DDR5-6000 desktop memory kit with aluminum "
            "heatspreader and Intel XMP 3.0 / AMD EXPO profiles."
        ),
    },
    {
        "name": "MSI B650 Motherboard",
        "category": "Computer Components",
        "price": 16999.0,
        "stock": 9,
        "description": (
            "AM5 ATX motherboard supporting Ryzen desktop processors, DDR5 "
            "memory, PCIe 4.0 M.2 slots, and 2.5G Ethernet."
        ),
    },
    # Storage Devices (3)
    {
        "name": "Samsung 990 EVO 1TB SSD",
        "category": "Storage Devices",
        "price": 7999.0,
        "stock": 22,
        "description": (
            "1TB PCIe 4.0 / 5.0 NVMe M.2 internal solid-state drive delivering "
            "sequential read speeds up to 5,000 MB/s."
        ),
    },
    {
        "name": "WD Black SN770 1TB SSD",
        "category": "Storage Devices",
        "price": 6999.0,
        "stock": 26,
        "description": (
            "1TB PCIe Gen4 NVMe M.2 gaming SSD engineered for fast game load "
            "times with read speeds up to 5,150 MB/s."
        ),
    },
    {
        "name": "Crucial P3 Plus 2TB SSD",
        "category": "Storage Devices",
        "price": 11499.0,
        "stock": 14,
        "description": (
            "2TB PCIe 4.0 NVMe M.2 internal SSD offering high-capacity storage "
            "and sequential reads up to 5,000 MB/s."
        ),
    },
    # Accessories (4)
    {
        "name": "Logitech C920 Webcam",
        "category": "Accessories",
        "price": 6495.0,
        "stock": 18,
        "description": (
            "Full HD 1080p USB webcam with glass lens, autofocus, automatic "
            "low-light correction, and dual stereo microphones."
        ),
    },
    {
        "name": "Anker USB-C Hub",
        "category": "Accessories",
        "price": 3499.0,
        "stock": 30,
        "description": (
            "7-in-1 aluminum USB-C adapter featuring 4K HDMI output, 100W Power "
            "Delivery pass-through, SD/microSD slots, and USB 3.0 ports."
        ),
    },
    {
        "name": "TP-Link Wi-Fi 6 Adapter",
        "category": "Accessories",
        "price": 2499.0,
        "stock": 21,
        "description": (
            "AX1800 dual-band Wi-Fi 6 USB 3.0 network adapter with high-gain "
            "antennas and WPA3 wireless security."
        ),
    },
    {
        "name": "Belkin 65W GaN USB-C Charger",
        "category": "Accessories",
        "price": 3299.0,
        "stock": 24,
        "description": (
            "Compact dual-port USB-C GaN fast wall charger delivering up to 65W "
            "Power Delivery for laptops, tablets, and smartphones."
        ),
    },
]


def normalize_text(value: str | None) -> str:
    """Normalize product names and categories for duplicate comparison."""
    if not value:
        return ""
    return " ".join(value.strip().lower().split())


def make_product_key(name: str | None, category: str | None) -> tuple[str, str]:
    """Return canonical (name, category) key for idempotency checks."""
    return (normalize_text(name), normalize_text(category))


def seed_products(dry_run: bool = False) -> tuple[int, int]:
    """Insert missing products into PostgreSQL safely and idempotently.

    Returns:
        Tuple of (inserted_count, skipped_count).
    """
    db = SessionLocal()
    inserted_count = 0
    skipped_count = 0

    try:
        existing_rows = db.query(Product.name, Product.category).all()
        existing_keys = {
            make_product_key(row.name, row.category) for row in existing_rows
        }

        to_insert: list[Product] = []

        for item in SEED_PRODUCTS:
            key = make_product_key(item["name"], item["category"])
            if key in existing_keys:
                skipped_count += 1
                print(
                    f"[SKIP]   {item['name']} ({item['category']}) — already exists"
                )
                continue

            existing_keys.add(key)
            inserted_count += 1

            if dry_run:
                print(
                    f"[INSERT] {item['name']} | Category: {item['category']} | "
                    f"Price: INR {item['price']:.0f} | Stock: {item['stock']}"
                )
            else:
                to_insert.append(
                    Product(
                        name=item["name"],
                        description=item["description"],
                        price=item["price"],
                        stock=item["stock"],
                        category=item["category"],
                    )
                )

        if not dry_run and to_insert:
            db.add_all(to_insert)
            db.commit()
            for product in to_insert:
                print(
                    f"[ADDED]  id={product.id} | {product.name} | "
                    f"{product.category} | INR {product.price:.0f} | stock={product.stock}"
                )
        elif dry_run:
            print("\nDry run complete. No database changes were committed.")

        print(
            f"\nSummary ({'DRY RUN' if dry_run else 'COMMITTED'}): "
            f"{inserted_count} {'would be inserted' if dry_run else 'inserted'}, "
            f"{skipped_count} skipped."
        )
        return inserted_count, skipped_count

    except SQLAlchemyError as exc:
        db.rollback()
        print(f"Database error during seeding (rolled back): {exc}", file=sys.stderr)
        raise
    except Exception as exc:
        db.rollback()
        print(f"Unexpected error during seeding (rolled back): {exc}", file=sys.stderr)
        raise
    finally:
        db.close()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Idempotently seed ShopStream electronics products into PostgreSQL."
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview products to insert without committing changes to PostgreSQL.",
    )
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    try:
        seed_products(dry_run=args.dry_run)
    except Exception:
        sys.exit(1)
