import { useState, useEffect } from 'react';
import { dictionaryAPI } from '@/db/api';
import type { DictionaryItem } from '@/types/types';

// 全局字典缓存
const dictionaryCache: Record<string, DictionaryItem[]> = {};
const pendingRequests: Record<string, Promise<DictionaryItem[]>> = {};

export function useDictionary(categoryCode: string) {
  const [items, setItems] = useState<DictionaryItem[]>(dictionaryCache[categoryCode] || []);
  const [loading, setLoading] = useState(!dictionaryCache[categoryCode]);

  useEffect(() => {
    async function fetchItems() {
      if (dictionaryCache[categoryCode]) {
        setItems(dictionaryCache[categoryCode]);
        setLoading(false);
        return;
      }

      try {
        if (!pendingRequests[categoryCode]) {
          pendingRequests[categoryCode] = dictionaryAPI.getEnabledItems(categoryCode);
        }
        
        const data = await pendingRequests[categoryCode];
        dictionaryCache[categoryCode] = data;
        setItems(data);
      } catch (error) {
        console.error(`获取字典项 [${categoryCode}] 失败:`, error);
      } finally {
        setLoading(false);
        delete pendingRequests[categoryCode];
      }
    }

    fetchItems();
  }, [categoryCode]);

  return { items, loading };
}

export function useDictionaries(categoryCodes: string[]) {
  const [dictionaries, setDictionaries] = useState<Record<string, DictionaryItem[]>>(() => {
    const initial: Record<string, DictionaryItem[]> = {};
    categoryCodes.forEach(code => {
      if (dictionaryCache[code]) {
        initial[code] = dictionaryCache[code];
      }
    });
    return initial;
  });
  
  const allCached = categoryCodes.every(code => !!dictionaryCache[code]);
  const [loading, setLoading] = useState(!allCached);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      console.log('Dictionary loading timeout for:', categoryCodes);
      setLoading(false);
      setError(new Error('字典加载超时'));
    }, 10000);

    async function fetchAll() {
      if (allCached) {
        setLoading(false);
        clearTimeout(timeout);
        return;
      }

      try {
        const results = await Promise.all(
          categoryCodes.map(async (code) => {
            if (dictionaryCache[code]) return dictionaryCache[code];
            
            if (!pendingRequests[code]) {
              pendingRequests[code] = dictionaryAPI.getEnabledItems(code);
            }
            const data = await pendingRequests[code];
            dictionaryCache[code] = data;
            return data;
          })
        );
        
        const newDicts: Record<string, DictionaryItem[]> = {};
        categoryCodes.forEach((code, index) => {
          newDicts[code] = results[index];
        });
        setDictionaries(newDicts);
        setError(null);
      } catch (error) {
        console.error('获取多个字典项失败:', error);
        setError(error as Error);
      } finally {
        setLoading(false);
        clearTimeout(timeout);
        categoryCodes.forEach(code => delete pendingRequests[code]);
      }
    }

    fetchAll();
  }, [categoryCodes.join(',')]);

  return { dictionaries, loading, error };
}
