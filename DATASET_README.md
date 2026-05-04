# Dataset Setup Instructions

To train this Face Mask Detection model, you will need a dataset structured as follows:

```
dataset/
├── with_mask/
│   ├── image1.jpg
│   ├── image2.png
│   └── ...
└── without_mask/
    ├── image1.jpg
    ├── image2.jpg
    └── ...
```

## How to get the data

1. Download the **Face Mask Detection Data** from Kaggle:
   - [Kaggle: Face Mask Detection Dataset](https://www.kaggle.com/datasets/omkargurav/face-mask-dataset) (or any similar Mask vs No Mask dataset).
2. Extract the downloaded zip file.
3. Rename the folders if necessary to exactly `with_mask` and `without_mask` and place them directly in the `dataset/` directory at the root of this project.

## Running the ML Pipeline

1. **EDA**: Run `python model_engine/eda.py` to ensure the dataset is loaded correctly and view the class distributions.
2. **Train**: Run `python model_engine/train_cnn.py` to train the neural network. This will output a `face_mask_model.h5` file in the `model_engine` folder.

Once training is complete, the `model.h5` is used by the backend.
