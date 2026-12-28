"""Draws simple original sample garments and adds them to the catalog. Run once: python seed.py"""
import base64
from pathlib import Path
from dotenv import load_dotenv
from PIL import Image, ImageDraw
from db import query

load_dotenv()
TOP = [(190,100),(250,80),(300,120),(350,80),(410,100),(540,200),(480,300),(430,260),(430,650),(170,650),(170,260),(120,300),(60,200)]
LONG = [(190,100),(250,80),(300,120),(350,80),(410,100),(500,170),(570,600),(500,620),(430,300),(430,650),(170,650),(170,300),(100,620),(30,600),(100,170)]
JEANS = [(180,80),(420,80),(470,720),(340,720),(300,280),(260,720),(130,720)]
DRESS = [(220,80),(260,80),(300,130),(340,80),(380,80),(400,300),(500,720),(100,720),(200,300)]
ITEMS = [("Violet tee", "T-shirts", TOP, "#7c3aed"), ("Navy shirt", "Shirts", LONG, "#1e3a8a"),
         ("Charcoal hoodie", "Hoodies", LONG, "#374151"), ("Brown jacket", "Jackets", LONG, "#78350f"),
         ("Blue jeans", "Jeans", JEANS, "#2563eb"), ("Red dress", "Dresses", DRESS, "#be123c")]
folder = Path(__file__).parent.parent / "assets" / "clothing"
folder.mkdir(parents=True, exist_ok=True)

for name, kind, shape, color in ITEMS:
    img = Image.new("RGB", (600, 800), "white")
    ImageDraw.Draw(img).polygon(shape, fill=color)
    path = folder / (name.lower().replace(" ", "-") + ".png")
    img.save(path)
    if not query("SELECT 1 FROM garments WHERE name=?", (name,)):
        data = "data:image/png;base64," + base64.b64encode(path.read_bytes()).decode()
        query("INSERT INTO garments(name,kind,gender,color,description,image) VALUES(?,?,?,?,?,?)",
              (name, kind, "Women" if kind == "Dresses" else "Unisex", color, "Sample drawing", data))
print("Sample catalog ready")
