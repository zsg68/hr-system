import * as personApi from '@/data/api/person';
import type { Person, PersonQueryParams, PaginatedResult } from '@/types/types';

export async function getPersonWithDetail(id: string): Promise<Person | null> {
  const person = await personApi.getPersonById(id);
  if (!person) return null;

  return person;
}

export async function getPersonList(params: PersonQueryParams): Promise<PaginatedResult<Person>> {
  return await personApi.queryPersons(params);
}

export async function createPersonRecord(person: Omit<Person, 'id' | 'created_at' | 'updated_at'>): Promise<Person> {
  return await personApi.createPerson(person);
}

export async function updatePersonRecord(id: string, data: Partial<Person>): Promise<Person> {
  return await personApi.updatePerson(id, data);
}

export async function deletePersonRecord(id: string): Promise<void> {
  return await personApi.deletePerson(id);
}

export async function restorePersonRecord(id: string): Promise<void> {
  return await personApi.restorePerson(id);
}

export async function batchDeletePersonRecords(ids: string[]): Promise<void> {
  return await personApi.batchDeletePersons(ids);
}

export async function batchRestorePersonRecords(ids: string[]): Promise<void> {
  return await personApi.batchRestorePersons(ids);
}

export async function importPersonData(
  persons: Partial<Person>[],
  mode: 'append' | 'update' | 'overwrite',
  onProgress?: (current: number, total: number, message: string) => void
): Promise<{ success: number; failed: number; errors: string[] }> {
  return await personApi.bulkImportPersons(persons, mode, onProgress);
}

export async function checkPersonExists(idCard: string): Promise<boolean> {
  const person = await personApi.getPersonByIdCard(idCard);
  return !!person;
}

export async function getAllPersonIds(params?: PersonQueryParams): Promise<string[]> {
  return await personApi.getAllPersonIds(params);
}
