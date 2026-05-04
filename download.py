import kagglehub
import shutil
import os
import glob

# Ensure the target directory exists
TARGET_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "dataset"))
WITH_MASK_DIR = os.path.join(TARGET_DIR, "with_mask")
WITHOUT_MASK_DIR = os.path.join(TARGET_DIR, "without_mask")

os.makedirs(WITH_MASK_DIR, exist_ok=True)
os.makedirs(WITHOUT_MASK_DIR, exist_ok=True)

def copy_images(src_dir, dest_dir):
    if not os.path.exists(src_dir): return
    for item in os.listdir(src_dir):
        src_path = os.path.join(src_dir, item)
        if os.path.isfile(src_path) and src_path.lower().endswith(('.png', '.jpg', '.jpeg')):
            # Prevent filename collisions by prefixing the parent folder name or a random string
            # For simplicity, we just use a simple counter or hash. Here we use the original name
            # but if it exists, we append a number.
            dest_path = os.path.join(dest_dir, item)
            counter = 1
            while os.path.exists(dest_path):
                name, ext = os.path.splitext(item)
                dest_path = os.path.join(dest_dir, f"{name}_{counter}{ext}")
                counter += 1
            shutil.copy2(src_path, dest_path)

print("Downloading Dataset 1: ashishjangra27/face-mask-12k-images-dataset")
path1 = kagglehub.dataset_download("ashishjangra27/face-mask-12k-images-dataset")
for split in ["Train", "Test", "Validation"]:
    copy_images(os.path.join(path1, "Face Mask Dataset", split, "WithMask"), WITH_MASK_DIR)
    copy_images(os.path.join(path1, "Face Mask Dataset", split, "WithoutMask"), WITHOUT_MASK_DIR)

print("Downloading Dataset 2: firebee/face-mask-detection-dataset")
path2 = kagglehub.dataset_download("firebee/face-mask-detection-dataset")
# The firebee dataset has 'with_mask 1' and 'without_mask' at the root
copy_images(os.path.join(path2, "with_mask 1"), WITH_MASK_DIR)
copy_images(os.path.join(path2, "without_mask"), WITHOUT_MASK_DIR)

print("Downloading Dataset 3: prithwirajmitra/covid-face-mask-detection-dataset")
path3 = kagglehub.dataset_download("prithwirajmitra/covid-face-mask-detection-dataset")
for split in ["Train", "Test", "Validation"]:
    copy_images(os.path.join(path3, "New Masks Dataset", split, "Mask"), WITH_MASK_DIR)
    copy_images(os.path.join(path3, "New Masks Dataset", split, "Non Mask"), WITHOUT_MASK_DIR)

print("Downloading Original Dataset 4: omkargurav/face-mask-dataset")
path4 = kagglehub.dataset_download("omkargurav/face-mask-dataset")
copy_images(os.path.join(path4, "data", "with_mask"), WITH_MASK_DIR)
copy_images(os.path.join(path4, "data", "without_mask"), WITHOUT_MASK_DIR)

print(f"Successfully merged all datasets into {TARGET_DIR}!")
print(f"Total 'with_mask' images: {len(os.listdir(WITH_MASK_DIR))}")
print(f"Total 'without_mask' images: {len(os.listdir(WITHOUT_MASK_DIR))}")
