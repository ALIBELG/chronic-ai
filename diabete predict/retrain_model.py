import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import train_test_split
from xgboost import XGBClassifier
import pickle

# Load data
df = pd.read_csv('diabetes-final.csv')

print("Dataset shape:", df.shape)
print("Columns:", df.columns.tolist())

# Encode categorical features
le_gender = LabelEncoder()
le_smoking = LabelEncoder()

df['gender_encoded'] = le_gender.fit_transform(df['gender'])
df['smoking_encoded'] = le_smoking.fit_transform(df['smoking_history'])

print("\nGender encoding:", dict(zip(le_gender.classes_, le_gender.transform(le_gender.classes_))))
print("Smoking encoding:", dict(zip(le_smoking.classes_, le_smoking.transform(le_smoking.classes_))))

# Prepare features
feature_cols = ['gender_encoded', 'age', 'hypertension', 'heart_disease', 'smoking_encoded', 'bmi', 'HbA1c_level', 'blood_glucose_level']
X = df[feature_cols]
y = df['diabetes']

# Scale features
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# Split data
X_train, X_test, y_train, y_test = train_test_split(X_scaled, y, test_size=0.2, random_state=42)

# Train model
model = XGBClassifier(n_estimators=100, random_state=42)
model.fit(X_train, y_train)

# Evaluate
accuracy = model.score(X_test, y_test)
print(f"\nModel accuracy: {accuracy:.4f}")

# Save model and scaler with protocol 3 for better compatibility
with open('modele_diabete_v2.pkl', 'wb') as f:
    pickle.dump(model, f, protocol=3)

with open('scaler_v2.pkl', 'wb') as f:
    pickle.dump(scaler, f, protocol=3)

# Save encoders
with open('encoders_v2.pkl', 'wb') as f:
    pickle.dump({'gender': le_gender, 'smoking': le_smoking}, f, protocol=3)

print("\nModel, scaler, and encoders saved successfully!")
print("Gender classes:", list(le_gender.classes_))
print("Smoking classes:", list(le_smoking.classes_))
