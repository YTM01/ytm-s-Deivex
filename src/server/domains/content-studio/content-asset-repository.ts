import "server-only";

import { DatabaseAppError, normalizeError } from "@/server/core/errors";
import { err, ok, type Result } from "@/server/core/result";
import {
  createServerSupabase,
  type InsertDto,
  type Tables,
} from "@/lib/supabase";

export type ContentAssetVersionRow = Tables<"content_asset_versions">;
export type ContentAssetRow = Tables<"content_assets">;
export type ContentAssetWithLatest = ContentAssetRow & {
  latest_version: ContentAssetVersionRow | null;
};
export type ContentAssetWithVersions = ContentAssetWithLatest & {
  versions: ContentAssetVersionRow[];
};

export async function fetchUserContentAssets(input: {
  userId: string;
  limit?: number;
}): Promise<Result<ContentAssetWithLatest[], Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: assets, error } = await supabase
      .from("content_assets")
      .select("*")
      .eq("user_id", input.userId)
      .neq("status", "archived")
      .order("updated_at", { ascending: false })
      .limit(input.limit ?? 30);

    if (error) {
      return err(new DatabaseAppError("Failed to fetch content assets", { cause: error.message }));
    }

    return hydrateLatestVersions(assets ?? []);
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function fetchUserContentAsset(input: {
  userId: string;
  assetId: string;
}): Promise<Result<ContentAssetWithVersions | null, Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: asset, error } = await supabase
      .from("content_assets")
      .select("*")
      .eq("id", input.assetId)
      .eq("user_id", input.userId)
      .maybeSingle();

    if (error) {
      return err(new DatabaseAppError("Failed to fetch content asset", { cause: error.message }));
    }

    if (!asset) return ok(null);

    const { data: versions, error: versionsError } = await supabase
      .from("content_asset_versions")
      .select("*")
      .eq("content_asset_id", asset.id)
      .order("version_number", { ascending: false });

    if (versionsError) {
      return err(
        new DatabaseAppError("Failed to fetch content asset versions", {
          cause: versionsError.message,
        })
      );
    }

    const latest =
      (versions ?? []).find((version) => version.id === asset.latest_version_id) ?? null;

    return ok({ ...asset, latest_version: latest, versions: versions ?? [] });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function createGeneratedContentAsset(input: {
  asset: InsertDto<"content_assets">;
  version: Omit<InsertDto<"content_asset_versions">, "content_asset_id" | "version_number">;
}): Promise<Result<ContentAssetWithVersions, Error>> {
  try {
    const supabase = createServerSupabase();
    const { data: asset, error: assetError } = await supabase
      .from("content_assets")
      .insert(input.asset)
      .select("*")
      .single();

    if (assetError || !asset) {
      return err(
        new DatabaseAppError("Failed to create content asset", {
          cause: assetError?.message,
        })
      );
    }

    const { data: version, error: versionError } = await supabase
      .from("content_asset_versions")
      .insert({
        ...input.version,
        content_asset_id: asset.id,
        version_number: 1,
      })
      .select("*")
      .single();

    if (versionError || !version) {
      return err(
        new DatabaseAppError("Failed to create content asset version", {
          cause: versionError?.message,
        })
      );
    }

    const { data: updatedAsset, error: updateError } = await supabase
      .from("content_assets")
      .update({ latest_version_id: version.id, status: "generated" })
      .eq("id", asset.id)
      .select("*")
      .single();

    if (updateError || !updatedAsset) {
      return err(
        new DatabaseAppError("Failed to attach latest content asset version", {
          cause: updateError?.message,
        })
      );
    }

    return ok({
      ...updatedAsset,
      latest_version: version,
      versions: [version],
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}

export async function appendGeneratedContentAssetVersion(input: {
  asset: ContentAssetWithVersions;
  version: Omit<InsertDto<"content_asset_versions">, "content_asset_id" | "version_number">;
}): Promise<Result<ContentAssetWithVersions, Error>> {
  try {
    const supabase = createServerSupabase();
    const nextVersion =
      Math.max(0, ...input.asset.versions.map((version) => version.version_number)) + 1;

    const { data: version, error: versionError } = await supabase
      .from("content_asset_versions")
      .insert({
        ...input.version,
        content_asset_id: input.asset.id,
        version_number: nextVersion,
      })
      .select("*")
      .single();

    if (versionError || !version) {
      return err(
        new DatabaseAppError("Failed to append content asset version", {
          cause: versionError?.message,
        })
      );
    }

    const { data: updatedAsset, error: updateError } = await supabase
      .from("content_assets")
      .update({
        latest_version_id: version.id,
        status: "generated",
        title: input.version.output?.title ?? input.asset.title,
      })
      .eq("id", input.asset.id)
      .select("*")
      .single();

    if (updateError || !updatedAsset) {
      return err(
        new DatabaseAppError("Failed to update content asset latest version", {
          cause: updateError?.message,
        })
      );
    }

    return ok({
      ...updatedAsset,
      latest_version: version,
      versions: [version, ...input.asset.versions],
    });
  } catch (error) {
    return err(normalizeError(error));
  }
}

async function hydrateLatestVersions(
  assets: ContentAssetRow[]
): Promise<Result<ContentAssetWithLatest[], Error>> {
  if (assets.length === 0) return ok([]);

  const versionIds = assets
    .map((asset) => asset.latest_version_id)
    .filter((id): id is string => Boolean(id));

  if (versionIds.length === 0) {
    return ok(assets.map((asset) => ({ ...asset, latest_version: null })));
  }

  const supabase = createServerSupabase();
  const { data: versions, error } = await supabase
    .from("content_asset_versions")
    .select("*")
    .in("id", versionIds);

  if (error) {
    return err(
      new DatabaseAppError("Failed to hydrate content asset versions", {
        cause: error.message,
      })
    );
  }

  const versionsById = new Map((versions ?? []).map((version) => [version.id, version]));

  return ok(
    assets.map((asset) => ({
      ...asset,
      latest_version: asset.latest_version_id
        ? versionsById.get(asset.latest_version_id) ?? null
        : null,
    }))
  );
}
