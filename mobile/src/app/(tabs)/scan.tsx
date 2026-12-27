import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { Button, Card, ErrorNotice, Field, Screen, Txt } from '../../components/ui';
import { parseProblemCode } from '../../lib/scan';

const NOT_OURS = 'This is not an Allez! problem code.';

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const opening = useRef(false);

  // The camera runs only while this tab is in view.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      setError(null);
      opening.current = false;
      return () => setFocused(false);
    }, []),
  );

  function open(text: string) {
    if (opening.current) return; // the camera reports the same code many times a second
    const code = parseProblemCode(text);
    if (!code) {
      setError(NOT_OURS);
      return;
    }
    opening.current = true;
    setTyped('');
    router.push(`/p/${code}`);
  }

  return (
    <Screen top>
      <Txt kind="title">Scan a problem</Txt>
      {permission?.granted ? (
        <View style={local.frame}>
          {focused && (
            <CameraView
              style={StyleSheet.absoluteFill}
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => open(data)}
            />
          )}
        </View>
      ) : (
        permission && (
          <Card>
            <Txt>Allow the camera to scan the label next to a problem.</Txt>
            {permission.canAskAgain ? (
              <Button label="Allow camera" onPress={() => void requestPermission()} />
            ) : (
              <Button label="Open settings" onPress={() => void Linking.openSettings()} />
            )}
          </Card>
        )
      )}
      <ErrorNotice error={error} />
      <Field
        label="Or type the code from the label"
        value={typed}
        onChangeText={setTyped}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={8}
        onSubmitEditing={() => open(typed)}
      />
      <Button variant="secondary" label="Open problem" disabled={typed.trim() === ''} onPress={() => open(typed)} />
    </Screen>
  );
}

const local = StyleSheet.create({
  frame: { aspectRatio: 1, borderRadius: 8, overflow: 'hidden', backgroundColor: '#000' },
});
