"""Pack the pinned Pixel Perfection Fidelity R2.0-88.97 entity art. CC BY-SA 4.0."""
from pathlib import Path
import argparse
from zipfile import ZipFile
from PIL import Image
import io

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("zip", type=Path, help="Unmodified Pixel Perfection Fidelity R2.0-88.97 ZIP")
args = parser.parse_args()
output = Path(__file__).resolve().parents[1] / "public/folio/mobs-ppf.20261212.png"
atlas = Image.new("RGBA", (128, 128))
with ZipFile(args.zip) as pack:
    for name, xy in [
        ("sheep/sheep", (0, 0)), ("sheep/sheep_wool", (0, 32)),
        ("pig/pig_temperate", (64, 0)), ("cow/cow_temperate", (0, 64)),
        ("chicken/chicken_temperate", (64, 64)),
    ]:
        with Image.open(io.BytesIO(pack.read("assets/minecraft/textures/entity/" + name + ".png"))) as texture:
            if texture.width != 64 or texture.height not in (32, 64):
                raise ValueError(f"Unexpected texture size for {name}: {texture.size}")
            atlas.paste(texture.convert("RGBA"), xy)
atlas.save(output, optimize=True)
