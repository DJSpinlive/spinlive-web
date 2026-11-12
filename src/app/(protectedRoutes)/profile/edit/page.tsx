"use client";

import { yupResolver } from "@hookform/resolvers/yup";
import Link from "next/link";
import { ChangeEvent, useEffect, useRef, useState } from "react";
import { SubmitHandler, useForm } from "react-hook-form";
import * as yup from "yup";

import { EditPencilIcon } from "@/components/assets";
import { RemoteAvatarImage } from "@/components/RemoteAvatarImage/RemoteAvatarImage";
import { FormButton } from "@/components/ui/form-button";
import { FormInput } from "@/components/ui/form-input";
import { cn } from "@/lib/utils";
import {
  useGetUserQuery,
  useUpdateUserMutation,
  useUploadUserAvatarMutation,
} from "@/store/api";
import type { User } from "@/types/user.types";
import { getErrorMessage } from "@/utilities/helpers";

const AVATAR_FALLBACK =
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=200&auto=format&fit=crop";

/** Upload limit enforced before sending; large files otherwise hang. */
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const AVATAR_UPLOAD_TIMEOUT_MS = 30_000;

interface EditProfileFormValues {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string;
  city: string;
  bio: string;
}

/** Local `YYYY-MM-DD`, comparable with `<input type="date">` values. */
function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

const editProfileSchema: yup.ObjectSchema<EditProfileFormValues> = yup.object({
  firstName: yup
    .string()
    .defined()
    .trim()
    .required("First name is required")
    .min(2, "First name must be at least 2 characters")
    .max(80, "First name must be at most 80 characters"),
  lastName: yup
    .string()
    .defined()
    .trim()
    .required("Last name is required")
    .min(2, "Last name must be at least 2 characters")
    .max(80, "Last name must be at most 80 characters"),
  dateOfBirth: yup
    .string()
    .defined()
    .test(
      "past-date",
      "Date of birth must be in the past",
      (v) => v.length === 0 || v < todayIsoDate()
    ),
  email: yup
    .string()
    .defined()
    .trim()
    .email("Enter a valid email address")
    .required("Email is required"),
  city: yup
    .string()
    .defined()
    .trim()
    .max(120, "Location must be at most 120 characters"),
  bio: yup
    .string()
    .defined()
    .trim()
    .max(2000, "Bio must be at most 2000 characters"),
});

function defaultValuesFromUser(user: User): EditProfileFormValues {
  /** Older accounts only have `display_name`; split it to seed first/last. */
  const [fallbackFirst = "", ...rest] = (user.display_name ?? "")
    .trim()
    .split(/\s+/);
  return {
    firstName: user.first_name?.trim() || fallbackFirst,
    lastName: user.last_name?.trim() || rest.join(" "),
    dateOfBirth: user.date_of_birth?.slice(0, 10) ?? "",
    email: user.email ?? "",
    city: user.location?.trim() ?? "",
    bio: user.bio?.trim() ?? "",
  };
}

export default function EditProfilePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hydratedUserIdRef = useRef<string | null>(null);

  const { data: user, isLoading, isError, refetch } = useGetUserQuery();
  const [updateUser, { isLoading: isSaving }] = useUpdateUserMutation();
  const [uploadAvatar, { isLoading: isUploadingAvatar }] =
    useUploadUserAvatarMutation();

  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const {
    register,
    reset,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EditProfileFormValues>({
    resolver: yupResolver(editProfileSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      email: "",
      city: "",
      bio: "",
    },
    mode: "onBlur",
  });

  useEffect(() => {
    if (!user) return;
    if (hydratedUserIdRef.current === user.id) return;
    hydratedUserIdRef.current = user.id;
    reset(defaultValuesFromUser(user));
  }, [user, reset]);

  const watchedName =
    `${watch("firstName") ?? ""} ${watch("lastName") ?? ""}`.trim();
  const displayNameHeading = watchedName.length ? watchedName : "Your profile";

  const triggerAvatarPick = () => fileInputRef.current?.click();

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;

    if (!file.type.startsWith("image/")) {
      setAvatarError("Please choose an image file.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError("Photo must be 5 MB or smaller.");
      return;
    }

    setAvatarError(null);
    const formData = new FormData();
    formData.append("file", file);
    const upload = uploadAvatar(formData);
    const timer = setTimeout(() => upload.abort(), AVATAR_UPLOAD_TIMEOUT_MS);
    try {
      await upload.unwrap();
    } catch (error: unknown) {
      if ((error as { name?: string })?.name === "AbortError") {
        setAvatarError("Upload timed out. Try a smaller photo.");
        return;
      }
      setAvatarError(
        getErrorMessage(error, {
          fallbackMessage:
            "Could not upload photo. Try again or pick another image.",
        })
      );
    } finally {
      clearTimeout(timer);
    }
  };

  const onSubmit: SubmitHandler<EditProfileFormValues> = async (values) => {
    if (!user) return;

    setSaveError(null);
    setSaveSuccess(false);
    try {
      const firstNameTrimmed = values.firstName.trim();
      const lastNameTrimmed = values.lastName.trim();
      const bioTrimmed = values.bio.trim();
      const cityTrimmed = values.city.trim();
      await updateUser({
        /** Full name is always derived so it can't disagree with first/last. */
        display_name: `${firstNameTrimmed} ${lastNameTrimmed}`,
        first_name: firstNameTrimmed,
        last_name: lastNameTrimmed,
        date_of_birth: values.dateOfBirth || null,
        bio: bioTrimmed,
        location: cityTrimmed.length > 0 ? cityTrimmed : undefined,
      }).unwrap();

      setSaveSuccess(true);
      reset(values);
    } catch (error: unknown) {
      setSaveError(
        getErrorMessage(error, {
          fallbackMessage:
            "Could not save changes. Check fields and try again.",
        })
      );
    }
  };

  if (isLoading && !user) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 pb-10">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#8b5cf6] border-t-transparent" />
        <p className="text-sm text-[#9ca3af]">Loading profile…</p>
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4 pb-10 text-center">
        <p className="text-lg font-semibold text-white">
          Could not load edit form
        </p>
        <p className="max-w-md text-sm text-[#9ca3af]">
          Check your connection or sign in again, then retry.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-xl bg-[#8b5cf6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7c4ddb]"
        >
          Retry
        </button>
      </div>
    );
  }

  const busyForm = isSaving || isUploadingAvatar || isSubmitting;

  return (
    <div className="pb-10">
      <div className="mb-6">
        <Link
          href="/profile"
          className="flex items-center gap-2 text-sm text-[#8b95b0] transition hover:text-white"
        >
          ← Back to profile
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-white">Edit Profile</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-2xl border border-[#1e2536] bg-[#0d1117] p-6">
            <h2 className="text-lg font-semibold text-white">Profile Photo</h2>
            <p className="mt-1 text-sm text-[#6b7280]">
              Update your public photo and preview your profile card.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-hidden
              onChange={handleAvatarChange}
            />

            <div className="mt-5 flex flex-col items-center rounded-xl border border-[#1e2536] bg-[#0b1018] p-5">
              <RemoteAvatarImage
                uri={user.avatar_url ?? ""}
                fallbackUri={AVATAR_FALLBACK}
                alt={displayNameHeading}
                width={96}
                height={96}
                className="h-24 w-24 rounded-full object-cover ring-2 ring-[#1e2536]"
              />

              <FormButton
                type="button"
                disabled={busyForm}
                className="mt-4 bg-[#1a2234] hover:bg-[#242f44]"
                onClick={triggerAvatarPick}
              >
                {isUploadingAvatar ? "Uploading…" : "Change Photo"}
              </FormButton>
              {avatarError ? (
                <p className="mt-2 text-center text-sm text-[#fca5a5]">
                  {avatarError}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <form
          className="space-y-6 rounded-2xl border border-[#1e2536] bg-[#0d1117] p-6"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {saveSuccess ? (
            <p
              role="status"
              className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
            >
              Profile updated.{" "}
              <Link href="/profile" className="font-semibold underline">
                Back to profile
              </Link>
            </p>
          ) : null}
          {saveError ? (
            <p className="rounded-xl border border-[#7f1d1d]/50 bg-[#450a0a]/40 px-4 py-3 text-sm text-[#fca5a5]">
              {saveError}
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormInput
              {...register("firstName")}
              label="First name"
              placeholder="Enter your first name"
              autoComplete="given-name"
              error={errors.firstName?.message}
            />
            <FormInput
              {...register("lastName")}
              label="Last name"
              placeholder="Enter your last name"
              autoComplete="family-name"
              error={errors.lastName?.message}
            />
            <FormInput
              {...register("dateOfBirth")}
              type="date"
              label="Date of birth"
              max={todayIsoDate()}
              autoComplete="bday"
              error={errors.dateOfBirth?.message}
            />
            <FormInput
              {...register("email")}
              type="email"
              label="Email"
              placeholder="your@email.com"
              error={errors.email?.message}
              readOnly
              className="cursor-not-allowed opacity-80"
            />
            <p className="sm:col-span-2 rounded-xl border border-dashed border-[#2d3548] bg-[#0b1018] px-4 py-3 text-sm text-[#6b7280]">
              Phone number updates are available in the SpinLive mobile app.
            </p>
          </div>

          <FormInput
            {...register("city")}
            label="City"
            placeholder="City or region"
            error={errors.city?.message}
          />

          <div>
            <p className="mb-2 block text-sm font-medium text-[#e7ebf5]">Bio</p>
            <textarea
              {...register("bio")}
              rows={5}
              placeholder="Tell people a little about yourself..."
              className={cn(
                "w-full resize-none rounded-xl border px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#5f6983] focus:border-[#4e5e92]",
                "border-transparent bg-[#04142a]",
                errors.bio ? "border-[#f87171]" : ""
              )}
            />
            {errors.bio ? (
              <p className="mt-1 text-sm text-[#fca5a5]">
                {errors.bio.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 border-t border-[#1e2536] pt-6 sm:flex-row sm:justify-end">
            <Link href="/profile" className="w-full sm:w-auto">
              <FormButton
                type="button"
                className="border border-[#1e2536] bg-transparent px-6 hover:border-[#2d3548] hover:bg-[#141a24]"
              >
                Cancel
              </FormButton>
            </Link>
            <FormButton
              type="submit"
              disabled={busyForm}
              className="w-full bg-[#8b5cf6] px-6 hover:bg-[#7c4ddb] sm:w-auto"
            >
              <span className="inline-flex items-center gap-2">
                <EditPencilIcon className="h-4 w-4" />
                {isSaving ? "Saving…" : "Save changes"}
              </span>
            </FormButton>
          </div>
        </form>
      </div>
    </div>
  );
}
