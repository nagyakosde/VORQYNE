import React from 'react';
import { Redirect } from 'expo-router';

export default function InboxRoute() {
  return <Redirect href="/private-messages" />;
}
