import AsyncStorage from '@react-native-async-storage/async-storage';

import { createProgressRepository } from './storage';

/** The app's progress repository, backed by AsyncStorage on the device. */
export const progressRepository = createProgressRepository(AsyncStorage);
