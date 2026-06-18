"""
AgroVision AI - Crop Yield Prediction Model Training Script
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Hybrid CNN-LSTM Deep Learning Model for Agricultural Forecasting

RUN THIS SCRIPT:
    python train_model.py

OUTPUTS:
    - Trained models (best_model.keras, final_model.keras)
    - Evaluation metrics (RMSE, MAE, R², MAPE)
    - Visualizations (4 PNG plots)
    - Predictions CSV file
    - Training history CSV file
"""

import pandas as pd
import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers, models, callbacks
from tensorflow.keras.optimizers import Adam
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import matplotlib.pyplot as plt
import matplotlib
matplotlib.use('Agg')
import os
import json
from datetime import datetime, timezone
import warnings
warnings.filterwarnings('ignore')

# ══════════════════════════════════════════════════════════════════════════════
# SETUP: Create output directories
# ══════════════════════════════════════════════════════════════════════════════
print("=" * 80)
print("🌾 AgroVision AI - CNN-LSTM Model Training")
print("=" * 80)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(SCRIPT_DIR)
OUTPUT_DIR = os.path.join(ROOT_DIR, "ml", "outputs")
PLOTS_DIR = os.path.join(OUTPUT_DIR, "plots")
PUBLIC_DATA = os.path.join(ROOT_DIR, "public", "data")   # model outputs go here
DATA_DIR = os.path.join(ROOT_DIR, "public", "New Data")  # v2 dataset (22 features, 5 sources)

# Create directories if they don't exist
os.makedirs(PLOTS_DIR, exist_ok=True)
print(f"✓ Output directories created: {OUTPUT_DIR}")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 1: Load Data
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 1: Loading training and testing data...")
print("=" * 80)

train_file = os.path.join(DATA_DIR, "v2_12_train_set.csv")
test_file = os.path.join(DATA_DIR, "v2_13_test_set.csv")

# Load CSV files
train_data = pd.read_csv(train_file)
test_data = pd.read_csv(test_file)

print(f"✓ Training data loaded: {train_data.shape}")
print(f"✓ Testing data loaded: {test_data.shape}")
print(f"\nTraining data columns: {list(train_data.columns)}")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 2: Prepare Features and Target
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 2: Preparing features and target variables...")
print("=" * 80)

# Target variable is the last column
target_col = 'yield_ton_ha'

# Features are all columns except target
feature_cols = [col for col in train_data.columns if col != target_col]

# Extract features and target
X_train = train_data[feature_cols].values
y_train = train_data[target_col].values

X_test = test_data[feature_cols].values
y_test = test_data[target_col].values

# Store crop_encoded for later per-crop analysis
crop_encoded_test = test_data['crop_encoded'].values

print(f"✓ Features shape: {X_train.shape}")
print(f"✓ Target shape: {y_train.shape}")
print(f"✓ Number of features: {len(feature_cols)}")
print(f"✓ Features: {feature_cols}")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 3: Reshape for CNN-LSTM
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 3: Reshaping data for CNN-LSTM architecture...")
print("=" * 80)

# CNN expects (samples, timesteps, features)
# Reshape from (samples, features) to (samples, 1, features)
num_samples_train = X_train.shape[0]
num_features = X_train.shape[1]

X_train_reshaped = X_train.reshape(num_samples_train, 1, num_features)
X_test_reshaped = X_test.reshape(X_test.shape[0], 1, num_features)

print(f"✓ Training data reshaped: {X_train_reshaped.shape}")
print(f"✓ Testing data reshaped: {X_test_reshaped.shape}")
print(f"  Format: (samples, timesteps, features)")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 4: Build CNN-LSTM Model
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 4: Building Hybrid CNN-LSTM model...")
print("=" * 80)

model = models.Sequential([
    # Input layer (implicit)
    # Shape: (batch_size, 1, num_features)
    
    # CNN Block 1: Extract spatial patterns
    layers.Conv1D(64, kernel_size=3, activation='relu', padding='same'),
    layers.MaxPooling1D(pool_size=1),  # Keep sequence length same for LSTM
    
    # CNN Block 2: Further feature extraction
    layers.Conv1D(32, kernel_size=2, activation='relu', padding='same'),
    
    # LSTM Block: Capture temporal patterns
    layers.LSTM(64, return_sequences=True, activation='relu'),
    layers.LSTM(32, return_sequences=False, activation='relu'),
    
    # Dense Block: Final prediction layers
    layers.Dense(64, activation='relu'),
    layers.Dropout(0.2),
    layers.Dense(32, activation='relu'),
    
    # Output layer: Single value (yield prediction)
    layers.Dense(1)
])

# Print model architecture
print("\n✓ Model Architecture:")
model.summary()

# ══════════════════════════════════════════════════════════════════════════════
# STEP 5: Compile Model
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 5: Compiling model...")
print("=" * 80)

optimizer = Adam(learning_rate=0.001)
model.compile(
    optimizer=optimizer,
    loss='mse',  # Mean Squared Error
    metrics=['mae']  # Mean Absolute Error
)

print("✓ Model compiled successfully")
print("  - Optimizer: Adam (lr=0.001)")
print("  - Loss: Mean Squared Error (MSE)")
print("  - Metrics: Mean Absolute Error (MAE)")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 6: Define Callbacks
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 6: Setting up training callbacks...")
print("=" * 80)

best_model_path = os.path.join(OUTPUT_DIR, "best_model.keras")

# Early Stopping: Stop training if validation loss doesn't improve
early_stop = callbacks.EarlyStopping(
    monitor='val_loss',
    patience=15,
    restore_best_weights=True,
    verbose=1
)

# Model Checkpoint: Save best model
model_checkpoint = callbacks.ModelCheckpoint(
    best_model_path,
    monitor='val_loss',
    save_best_only=True,
    verbose=1
)

# Reduce Learning Rate on Plateau
reduce_lr = callbacks.ReduceLROnPlateau(
    monitor='val_loss',
    factor=0.5,
    patience=7,
    min_lr=1e-6,
    verbose=1
)

callbacks_list = [early_stop, model_checkpoint, reduce_lr]
print("✓ Callbacks configured:")
print("  - EarlyStopping (patience=15)")
print("  - ModelCheckpoint (save best model)")
print("  - ReduceLROnPlateau (factor=0.5, patience=7)")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 7: Train Model
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 7: Training the model...")
print("=" * 80)
print(f"Training for max 100 epochs with batch size 16")
print(f"Validation split: 20%\n")

history = model.fit(
    X_train_reshaped, y_train,
    epochs=100,
    batch_size=16,
    validation_split=0.2,
    callbacks=callbacks_list,
    verbose=1
)

print("\n✓ Training completed!")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 8: Save Final Model
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 8: Saving trained model...")
print("=" * 80)

final_model_path = os.path.join(OUTPUT_DIR, "final_model.keras")
model.save(final_model_path)

print(f"✓ Final model saved: {final_model_path}")
print(f"✓ Best model saved: {best_model_path}")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 9: Make Predictions
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 9: Making predictions on test set...")
print("=" * 80)

y_pred = model.predict(X_test_reshaped)
y_pred = y_pred.flatten()  # Convert from (n, 1) to (n,)

print(f"✓ Predictions shape: {y_pred.shape}")
print(f"✓ Sample predictions (first 5): {y_pred[:5]}")
print(f"✓ Sample actuals (first 5): {y_test[:5]}")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 10: Calculate Metrics
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 10: Calculating evaluation metrics...")
print("=" * 80)

# RMSE: Root Mean Squared Error
mse = mean_squared_error(y_test, y_pred)
rmse = np.sqrt(mse)

# MAE: Mean Absolute Error
mae = mean_absolute_error(y_test, y_pred)

# R²: Coefficient of Determination
r2 = r2_score(y_test, y_pred)

# MAPE: Mean Absolute Percentage Error
# Avoid division by zero
mape = np.mean(np.abs((y_test - y_pred) / (np.abs(y_test) + 1e-8))) * 100

print(f"\n✓ METRICS ON TEST SET:")
print(f"  • RMSE (Root Mean Squared Error): {rmse:.6f}")
print(f"  • MAE  (Mean Absolute Error):     {mae:.6f}")
print(f"  • R²   (Coefficient of Determination): {r2:.6f}")
print(f"  • MAPE (Mean Absolute % Error):   {mape:.2f}%")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 11: Save Metrics to File
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 11: Saving metrics to file...")
print("=" * 80)

metrics_file = os.path.join(OUTPUT_DIR, "model_metrics.txt")
with open(metrics_file, 'w') as f:
    f.write("=" * 80 + "\n")
    f.write("AgroVision AI - Model Evaluation Metrics\n")
    f.write("=" * 80 + "\n\n")
    f.write(f"RMSE (Root Mean Squared Error): {rmse:.6f}\n")
    f.write(f"MAE  (Mean Absolute Error):     {mae:.6f}\n")
    f.write(f"R²   (Coefficient of Determination): {r2:.6f}\n")
    f.write(f"MAPE (Mean Absolute % Error):   {mape:.2f}%\n")
    f.write("\n" + "=" * 80 + "\n")
    f.write(f"Test set size: {len(y_test)}\n")
    f.write(f"Model: Hybrid CNN-LSTM\n")
    f.write(f"Epochs trained: {len(history.history['loss'])}\n")

print(f"✓ Metrics saved to: {metrics_file}")

accuracy = max(0.0, min(100.0, (1.0 - mae / (float(np.mean(y_test)) + 1e-8)) * 100.0))

# Build per-crop metrics for the dashboard
per_crop_metrics = {}
crop_code_map = {
    0: "Cotton", 1: "Maize", 2: "Potatoes", 3: "Pulses",
    4: "Rice",   5: "Sorghum", 6: "Sunflower", 7: "Tomatoes", 8: "Wheat",
}
for code, name in crop_code_map.items():
    mask = crop_encoded_test == code
    if mask.sum() == 0:
        continue
    cy_test = y_test[mask]
    cy_pred = y_pred[mask]
    c_rmse = float(np.sqrt(mean_squared_error(cy_test, cy_pred)))
    c_mae  = float(mean_absolute_error(cy_test, cy_pred))
    c_r2   = float(max(0.0, r2_score(cy_test, cy_pred)))
    c_mape = float(np.mean(np.abs((cy_test - cy_pred) / (np.abs(cy_test) + 1e-8))) * 100)
    c_acc  = float(max(0.0, min(100.0, (1.0 - c_mae / (float(np.mean(cy_test)) + 1e-8)) * 100.0)))
    per_crop_metrics[name] = {
        "rmse": round(c_rmse, 6),
        "mae":  round(c_mae, 6),
        "r2":   round(c_r2, 4),
        "mape": round(c_mape, 2),
        "accuracy": round(c_acc, 1),
        "testSamples": int(mask.sum()),
        "latestPredicted": round(float(cy_pred[-1]), 6),
    }

metrics_json = {
    "trained": True,
    "trainedAt": datetime.now(timezone.utc).isoformat(),
    "modelType": "CNN-LSTM",
    "framework": "TensorFlow (Keras)",
    "datasetVersion": "v2",
    "numFeatures": int(X_train.shape[1]),
    "trainRows": int(len(y_train)),
    "testRows": int(len(y_test)),
    "epochs": int(len(history.history['loss'])),
    "metrics": {
        "rmse": float(rmse),
        "mae": float(mae),
        "r2": float(r2),
        "mape": float(mape),
        "accuracy": float(accuracy),
    },
    "perCrop": per_crop_metrics,
}
public_metrics = os.path.join(PUBLIC_DATA, "model_metrics.json")
os.makedirs(PUBLIC_DATA, exist_ok=True)
with open(public_metrics, "w", encoding="utf-8") as jf:
    json.dump(metrics_json, jf, indent=2)
print(f"✓ Metrics JSON for dashboard: {public_metrics}")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 12: Save Training History
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 12: Saving training history...")
print("=" * 80)

history_df = pd.DataFrame({
    'epoch': range(1, len(history.history['loss']) + 1),
    'loss': history.history['loss'],
    'val_loss': history.history['val_loss'],
    'mae': history.history['mae'],
    'val_mae': history.history['val_mae']
})

history_csv = os.path.join(OUTPUT_DIR, "training_history.csv")
history_df.to_csv(history_csv, index=False)

print(f"✓ Training history saved to: {history_csv}")
print(f"  Total epochs: {len(history_df)}")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 13: Save Predictions
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 13: Saving test predictions...")
print("=" * 80)

predictions_df = pd.DataFrame({
    'crop_encoded': crop_encoded_test,
    'actual_yield': y_test,
    'predicted_yield': y_pred,
    'absolute_error': np.abs(y_test - y_pred),
    'percentage_error': np.abs((y_test - y_pred) / (np.abs(y_test) + 1e-8)) * 100
})

predictions_csv = os.path.join(OUTPUT_DIR, "test_predictions.csv")
predictions_df.to_csv(predictions_csv, index=False)

print(f"✓ Predictions saved to: {predictions_csv}")
print(f"  Sample predictions:\n{predictions_df.head()}")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 14: Plot 1 - Training History
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("STEP 14: Generating visualizations...")
print("=" * 80)

plt.figure(figsize=(12, 5))

plt.subplot(1, 2, 1)
plt.plot(history.history['loss'], label='Training Loss', linewidth=2)
plt.plot(history.history['val_loss'], label='Validation Loss', linewidth=2)
plt.xlabel('Epoch', fontsize=12)
plt.ylabel('Loss (MSE)', fontsize=12)
plt.title('Training & Validation Loss Over Epochs', fontsize=14, fontweight='bold')
plt.legend(fontsize=11)
plt.grid(True, alpha=0.3)

plt.subplot(1, 2, 2)
plt.plot(history.history['mae'], label='Training MAE', linewidth=2)
plt.plot(history.history['val_mae'], label='Validation MAE', linewidth=2)
plt.xlabel('Epoch', fontsize=12)
plt.ylabel('MAE', fontsize=12)
plt.title('Training & Validation MAE Over Epochs', fontsize=14, fontweight='bold')
plt.legend(fontsize=11)
plt.grid(True, alpha=0.3)

plt.tight_layout()
training_plot = os.path.join(PLOTS_DIR, "training_history.png")
plt.savefig(training_plot, dpi=300, bbox_inches='tight')
plt.close()

print(f"✓ Plot 1 saved: training_history.png")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 15: Plot 2 - Actual vs Predicted
# ══════════════════════════════════════════════════════════════════════════════

plt.figure(figsize=(10, 8))

plt.scatter(y_test, y_pred, alpha=0.6, s=50, edgecolors='k', linewidth=0.5)

# Perfect prediction line
min_val = min(y_test.min(), y_pred.min())
max_val = max(y_test.max(), y_pred.max())
plt.plot([min_val, max_val], [min_val, max_val], 'r--', linewidth=2, label='Perfect Prediction')

plt.xlabel('Actual Yield (ton/ha)', fontsize=12)
plt.ylabel('Predicted Yield (ton/ha)', fontsize=12)
plt.title('Actual vs Predicted Crop Yield', fontsize=14, fontweight='bold')
plt.legend(fontsize=11)
plt.grid(True, alpha=0.3)

# Add R² to plot
plt.text(0.05, 0.95, f'R² = {r2:.4f}\nRMSE = {rmse:.4f}', 
         transform=plt.gca().transAxes, 
         fontsize=12, 
         verticalalignment='top',
         bbox=dict(boxstyle='round', facecolor='wheat', alpha=0.5))

plt.tight_layout()
actual_pred_plot = os.path.join(PLOTS_DIR, "actual_vs_predicted.png")
plt.savefig(actual_pred_plot, dpi=300, bbox_inches='tight')
plt.close()

print(f"✓ Plot 2 saved: actual_vs_predicted.png")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 16: Plot 3 - Residuals Distribution
# ══════════════════════════════════════════════════════════════════════════════

residuals = y_test - y_pred

plt.figure(figsize=(12, 5))

plt.subplot(1, 2, 1)
plt.hist(residuals, bins=20, edgecolor='black', alpha=0.7, color='skyblue')
plt.xlabel('Prediction Error (Residuals)', fontsize=12)
plt.ylabel('Frequency', fontsize=12)
plt.title('Distribution of Prediction Errors', fontsize=14, fontweight='bold')
plt.axvline(x=0, color='red', linestyle='--', linewidth=2, label='Zero Error')
plt.legend(fontsize=11)
plt.grid(True, alpha=0.3, axis='y')

plt.subplot(1, 2, 2)
plt.scatter(y_pred, residuals, alpha=0.6, s=50, edgecolors='k', linewidth=0.5)
plt.axhline(y=0, color='red', linestyle='--', linewidth=2)
plt.xlabel('Predicted Yield (ton/ha)', fontsize=12)
plt.ylabel('Residuals (Actual - Predicted)', fontsize=12)
plt.title('Residual Plot', fontsize=14, fontweight='bold')
plt.grid(True, alpha=0.3)

plt.tight_layout()
residuals_plot = os.path.join(PLOTS_DIR, "residuals.png")
plt.savefig(residuals_plot, dpi=300, bbox_inches='tight')
plt.close()

print(f"✓ Plot 3 saved: residuals.png")

# ══════════════════════════════════════════════════════════════════════════════
# STEP 17: Plot 4 - Per-Crop Performance
# ══════════════════════════════════════════════════════════════════════════════

# Calculate RMSE per crop
# Crop encoding: Cotton=0, Maize=1, Potatoes=2, Pulses=3,
# Rice=4, Sorghum=5, Sunflower=6, Tomatoes=7, Wheat=8
crop_names = ['Cotton', 'Maize', 'Potatoes', 'Pulses', 'Rice', 'Sorghum', 'Sunflower', 'Tomatoes', 'Wheat']
crop_rmse = []

for crop_id in range(len(crop_names)):
    mask = crop_encoded_test == crop_id
    if mask.sum() > 0:
        crop_y_test = y_test[mask]
        crop_y_pred = y_pred[mask]
        crop_mse = mean_squared_error(crop_y_test, crop_y_pred)
        crop_rmse.append(np.sqrt(crop_mse))
    else:
        crop_rmse.append(0)

# Filter only crops with data
crops_with_data = [(crop_names[i], crop_rmse[i]) for i in range(len(crop_names)) if crop_rmse[i] > 0]
crop_names_filtered = [c[0] for c in crops_with_data]
crop_rmse_filtered = [c[1] for c in crops_with_data]

plt.figure(figsize=(12, 6))

bars = plt.bar(crop_names_filtered, crop_rmse_filtered, color='steelblue', edgecolor='black', linewidth=1.5)

# Color bars by performance
for i, bar in enumerate(bars):
    if crop_rmse_filtered[i] < rmse:
        bar.set_color('lightgreen')
    else:
        bar.set_color('lightcoral')

plt.xlabel('Crop Type', fontsize=12)
plt.ylabel('RMSE', fontsize=12)
plt.title('Model Performance per Crop Type (Test Set)', fontsize=14, fontweight='bold')
plt.axhline(y=rmse, color='red', linestyle='--', linewidth=2, label=f'Overall RMSE ({rmse:.4f})')
plt.xticks(rotation=45, ha='right')
plt.legend(fontsize=11)
plt.grid(True, alpha=0.3, axis='y')

plt.tight_layout()
per_crop_plot = os.path.join(PLOTS_DIR, "per_crop_performance.png")
plt.savefig(per_crop_plot, dpi=300, bbox_inches='tight')
plt.close()

print(f"✓ Plot 4 saved: per_crop_performance.png")

# ══════════════════════════════════════════════════════════════════════════════
# FINAL SUMMARY
# ══════════════════════════════════════════════════════════════════════════════
print("\n" + "=" * 80)
print("✓ TRAINING COMPLETE! All outputs saved successfully!")
print("=" * 80)

print("\n📊 MODEL PERFORMANCE:")
print(f"  • RMSE: {rmse:.6f}")
print(f"  • MAE:  {mae:.6f}")
print(f"  • R²:   {r2:.6f}")
print(f"  • MAPE: {mape:.2f}%")

print("\n📁 FILES SAVED:")
print(f"  • Best Model:        ml/outputs/best_model.keras")
print(f"  • Final Model:       ml/outputs/final_model.keras")
print(f"  • Metrics:           ml/outputs/model_metrics.txt")
print(f"  • Predictions:       ml/outputs/test_predictions.csv")
print(f"  • Training History:  ml/outputs/training_history.csv")

print("\n📈 PLOTS SAVED:")
print(f"  • ml/outputs/plots/training_history.png")
print(f"  • ml/outputs/plots/actual_vs_predicted.png")
print(f"  • ml/outputs/plots/residuals.png")
print(f"  • ml/outputs/plots/per_crop_performance.png")

print("\n" + "=" * 80)
print("🌾 AgroVision AI Model Training - SUCCESS!")
print("=" * 80 + "\n")
