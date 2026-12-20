// Kleine Ausschnitte aus der Free Exercise DB, im selben Format wie dist/exercises.json.
// Damit laufen die Tests ohne Netz und immer gleich.
const bilder = (id, n = 2) => Array.from({ length: n }, (_, i) => `${id}/${i}.jpg`);
const e = (id, name, category, mechanic, equipment, primaryMuscles, secondaryMuscles = [], level = 'beginner', images = bilder(id)) => ({
  id, name, category, mechanic, equipment, primaryMuscles, secondaryMuscles,
  instructions: [`Schritt 1 für ${name}.`, `Schritt 2 für ${name}.`], images, level, force: null,
});

export const FIXTURE = [
  // Hauptübungen
  e('Barbell_Squat', 'Barbell Squat', 'strength', 'compound', 'barbell', ['quadriceps'], ['glutes', 'hamstrings']),
  e('Barbell_Bench_Press_-_Medium_Grip', 'Barbell Bench Press - Medium Grip', 'strength', 'compound', 'barbell', ['chest'], ['triceps', 'shoulders']),
  e('Barbell_Deadlift', 'Barbell Deadlift', 'strength', 'compound', 'barbell', ['lower back'], ['glutes', 'hamstrings', 'traps'], 'intermediate'),
  e('Plank', 'Plank', 'strength', 'isometric', 'body only', ['abdominals']),
  e('Running_Treadmill', 'Running, Treadmill', 'cardio', 'compound', 'machine', ['quadriceps'], [], 'beginner', bilder('Running_Treadmill', 1)),
  // Beine
  e('Romanian_Deadlift', 'Romanian Deadlift', 'strength', 'compound', 'barbell', ['hamstrings'], ['glutes']),
  e('Split_Squat_with_Dumbbells', 'Split Squat with Dumbbells', 'strength', 'compound', 'dumbbell', ['quadriceps'], ['glutes']),
  e('Leg_Press', 'Leg Press', 'strength', 'compound', 'machine', ['quadriceps'], ['glutes']),
  e('Barbell_Hip_Thrust', 'Barbell Hip Thrust', 'strength', 'compound', 'barbell', ['glutes'], ['hamstrings']),
  // Rücken
  e('Bent_Over_Barbell_Row', 'Bent Over Barbell Row', 'strength', 'compound', 'barbell', ['middle back'], ['lats', 'biceps']),
  e('Pullups', 'Pullups', 'strength', 'compound', 'body only', ['lats'], ['biceps'], 'intermediate'),
  // Brust, Schulter, Arme
  e('Incline_Dumbbell_Press', 'Incline Dumbbell Press', 'strength', 'compound', 'dumbbell', ['chest'], ['shoulders']),
  e('Dumbbell_Shoulder_Press', 'Dumbbell Shoulder Press', 'strength', 'compound', 'dumbbell', ['shoulders'], ['triceps']),
  e('Side_Lateral_Raise', 'Side Lateral Raise', 'strength', 'isolation', 'dumbbell', ['shoulders'], [], 'beginner', bilder('Side_Lateral_Raise', 1)),
  e('Dumbbell_Bicep_Curl', 'Dumbbell Bicep Curl', 'strength', 'isolation', 'dumbbell', ['biceps'], ['forearms']),
  e('Triceps_Pushdown', 'Triceps Pushdown', 'strength', 'isolation', 'cable', ['triceps'], []),
  // Ohne Foto und nicht im Pool: Dehnen
  e('Hamstring_Stretch', 'Hamstring Stretch', 'stretching', 'isolation', 'body only', ['hamstrings'], [], 'beginner', []),
];
