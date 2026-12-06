import * as profileService from "../services/profile.service.js";

import {
  usernameSchema,
  updateProfileSchema,
} from "../validators/reputation.validator.js";

import { asyncHandler } from "../utils/asyncHandler.js";

export const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.getProfileById(req.user!.userId);

  res.json({
    success: true,
    data: profile,
  });
});

export const getPublicProfile = asyncHandler(async (req, res) => {
  const username = usernameSchema.parse(req.params.username);

  const profile = await profileService.getPublicProfile(username);

  res.json({
    success: true,
    data: profile,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const input = updateProfileSchema.parse(req.body);

  const user = await profileService.updateProfile(req.user!.userId, input);

  res.json({
    success: true,
    message: "Profile updated successfully",
    data: user,
  });
});
