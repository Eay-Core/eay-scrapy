import type { Recipe, ReloadRecipesResponse, SaveRecipeInput } from '../../types/engine';
import { engineFetch } from './http';

export function listRecipes(base: string, signal?: AbortSignal): Promise<Recipe[]> {
  return engineFetch<Recipe[]>(base, '/api/v1/recipes', { signal });
}

export function saveRecipe(base: string, recipe: SaveRecipeInput): Promise<Recipe> {
  return engineFetch<Recipe>(base, '/api/v1/recipes', {
    method: 'POST',
    body: JSON.stringify(recipe),
  });
}

export function deleteRecipe(base: string, id: string): Promise<void> {
  return engineFetch<void>(base, `/api/v1/recipes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function reloadRecipes(base: string): Promise<ReloadRecipesResponse> {
  return engineFetch<ReloadRecipesResponse>(base, '/api/v1/recipes/reload', {
    method: 'POST',
  });
}
