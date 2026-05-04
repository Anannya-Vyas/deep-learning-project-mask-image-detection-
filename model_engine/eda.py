import os
import matplotlib.pyplot as plt
import seaborn as sns
import glob
from PIL import Image
import numpy as np

# Configuration
DATASET_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "dataset")
CATEGORIES = ["with_mask", "without_mask"]

def plot_class_distribution():
    """Plots a bar chart showing the number of images per class."""
    counts = []
    for category in CATEGORIES:
        path = os.path.join(DATASET_DIR, category)
        if os.path.exists(path):
            num_images = len(os.listdir(path))
            counts.append(num_images)
        else:
            counts.append(0)
            print(f"Directory missing: {path}")
    
    plt.figure(figsize=(8, 6))
    sns.barplot(x=CATEGORIES, y=counts, palette=["#2ecc71", "#e74c3c"])
    plt.title("Face Mask Dataset Class Distribution", fontsize=16)
    plt.xlabel("Class", fontsize=12)
    plt.ylabel("Number of Images", fontsize=12)
    plt.savefig("class_distribution.png")
    print("Saved class distribution plot to class_distribution.png")
    # plt.show()

def show_sample_images():
    """Displays random sample images from both categories."""
    plt.figure(figsize=(12, 6))
    for i, category in enumerate(CATEGORIES):
        path = os.path.join(DATASET_DIR, category)
        if not os.path.exists(path):
            continue
            
        images = glob.glob(os.path.join(path, "*.jpg")) + glob.glob(os.path.join(path, "*.jpeg")) + glob.glob(os.path.join(path, "*.png"))
        if not images:
            continue
            
        # Select 3 random images
        sample_images = np.random.choice(images, 3, replace=False)
        
        for j, img_path in enumerate(sample_images):
            img = Image.open(img_path)
            plt.subplot(2, 3, i*3 + j + 1)
            plt.imshow(img)
            plt.title(category)
            plt.axis("off")
            
    plt.tight_layout()
    plt.savefig("sample_images.png")
    print("Saved sample images plot to sample_images.png")
    # plt.show()

if __name__ == "__main__":
    print(f"Starting EDA on dataset at {DATASET_DIR}...")
    if not os.path.exists(DATASET_DIR):
        print("ERROR: Dataset directory not found.")
        print("Please create a 'dataset' folder in the root directory and add 'with_mask' and 'without_mask' subfolders containing the images.")
    else:
        plot_class_distribution()
        show_sample_images()
        print("EDA Complete.")
