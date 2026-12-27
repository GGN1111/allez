import { router } from 'expo-router';
import { Button, Screen, Txt } from './ui';

/** For an entry that was deleted elsewhere while it was open here. */
export function Gone({ what }: { what: string }) {
  return (
    <Screen>
      <Txt>This {what} has been deleted.</Txt>
      <Button label="Go back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
    </Screen>
  );
}
