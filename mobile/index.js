// The background task must be defined before the router loads: the system may start the app without any screen.
import './src/sync/background';
import 'expo-router/entry';
