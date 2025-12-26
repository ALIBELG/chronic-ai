import pandas as pd

df = pd.read_csv('diabetes-final.csv')
print('Dataset shape:', df.shape)
print('\nColumn names (features):')
for i, col in enumerate(df.columns[:-1]):
    print(f'{i+1}. {col}')
print('\nTarget column:', df.columns[-1])
print('\nValue counts for categorical features:')
print('Gender:', df['gender'].unique())
print('Smoking history:', df['smoking_history'].unique())
