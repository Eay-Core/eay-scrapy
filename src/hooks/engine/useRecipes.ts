import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteRecipe,
  listRecipes,
  reloadRecipes,
  saveRecipe,
} from '../../lib/engine/recipes';
import type { SaveRecipeInput } from '../../types/engine';
import { engineKey, useEngine } from './EngineContext';

export function useRecipes() {
  const { base, status } = useEngine();

  return useQuery({
    queryKey: engineKey(base, 'recipes'),
    queryFn: ({ signal }) => listRecipes(base, signal),
    enabled: status === 'ready',
  });
}

export function useSaveRecipe() {
  const { base } = useEngine();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recipe: SaveRecipeInput) => saveRecipe(base, recipe),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'recipes') });
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'health') });
    },
  });
}

export function useDeleteRecipe() {
  const { base } = useEngine();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteRecipe(base, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'recipes') });
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'health') });
    },
  });
}

export function useReloadRecipes() {
  const { base } = useEngine();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => reloadRecipes(base),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'recipes') });
      void queryClient.invalidateQueries({ queryKey: engineKey(base, 'health') });
    },
  });
}
