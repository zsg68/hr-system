import * as meetingApi from '@/data/api/meeting';
import type { MeetingArchive, MeetingMaterial, MeetingExecution, MeetingQueryParams } from '@/types/types';

export async function getMeetingList(params: MeetingQueryParams): Promise<{ data: MeetingArchive[]; total: number; page: number; page_size: number; total_pages: number }> {
  return await meetingApi.queryMeetings(params);
}

export async function getMeeting(id: string): Promise<MeetingArchive | null> {
  return await meetingApi.getMeetingById(id);
}

export async function createMeetingRecord(meeting: Omit<MeetingArchive, 'id' | 'created_at' | 'updated_at'>): Promise<MeetingArchive> {
  return await meetingApi.createMeeting(meeting);
}

export async function updateMeetingRecord(id: string, meeting: Partial<MeetingArchive>): Promise<MeetingArchive> {
  return await meetingApi.updateMeeting(id, meeting);
}

export async function deleteMeetingRecord(id: string): Promise<void> {
  return await meetingApi.deleteMeeting(id);
}

export async function getMeetingMaterials(archiveId: string): Promise<MeetingMaterial[]> {
  return await meetingApi.getMeetingMaterials(archiveId);
}

export async function createMeetingMaterial(material: Omit<MeetingMaterial, 'id' | 'created_at'>): Promise<MeetingMaterial> {
  return await meetingApi.createMeetingMaterial(material);
}

export async function deleteMeetingMaterial(id: string): Promise<void> {
  return await meetingApi.deleteMeetingMaterial(id);
}

export async function getMeetingExecutions(archiveId: string): Promise<MeetingExecution[]> {
  return await meetingApi.getMeetingExecutions(archiveId);
}

export async function createMeetingExecution(execution: Omit<MeetingExecution, 'id' | 'created_at' | 'updated_at'>): Promise<MeetingExecution> {
  return await meetingApi.createMeetingExecution(execution);
}

export async function updateMeetingExecution(id: string, execution: Partial<MeetingExecution>): Promise<MeetingExecution> {
  return await meetingApi.updateMeetingExecution(id, execution);
}

export async function deleteMeetingExecution(id: string): Promise<void> {
  return await meetingApi.deleteMeetingExecution(id);
}

export async function importMeetings(meetings: Omit<MeetingArchive, 'id' | 'created_at' | 'updated_at'>[]): Promise<{ success: number; failed: number; errors: string[] }> {
  return await meetingApi.batchImportMeetings(meetings);
}

export async function getMeetingStatistics(companyName?: string, month?: string): Promise<{ total: number; byStatus: Record<string, number>; byIssueType: Record<string, number> }> {
  return await meetingApi.getMeetingStatistics(companyName, month);
}
