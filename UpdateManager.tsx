import { useEffect, useRef } from 'react';
import { Alert, Platform } from 'react-native';
import * as Updates from 'expo-updates';

export default function UpdateManager() {
  const hasChecked = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'android' || !Updates.isEnabled || hasChecked.current) {
      return;
    }

    hasChecked.current = true;

    const checkForUpdate = async () => {
      try {
        const update = await Updates.checkForUpdateAsync();

        if (!update.isAvailable) {
          return;
        }

        Alert.alert(
          'VORQYNE-frissítés',
          'Új VORQYNE-frissítés érhető el. Szeretnéd telepíteni?',
          [
            { text: 'Most nem', style: 'cancel' },
            {
              text: 'Frissítés',
              onPress: async () => {
                try {
                  await Updates.fetchUpdateAsync();
                  await Updates.reloadAsync();
                } catch (error) {
                  console.warn('A VORQYNE frissítése nem sikerült:', error);
                  Alert.alert(
                    'Frissítés sikertelen',
                    'Most nem sikerült letölteni a frissítést. Próbáld újra később.'
                  );
                }
              }
            }
          ],
          { cancelable: true }
        );
      } catch (error) {
        // Offline állapot vagy átmeneti szerverhiba esetén az app változatlanul használható.
        console.warn('VORQYNE update check failed:', error);
      }
    };

    void checkForUpdate();
  }, []);

  return null;
}
