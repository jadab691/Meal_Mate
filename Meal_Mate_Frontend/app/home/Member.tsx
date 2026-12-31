import * as Clipboard from "expo-clipboard";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  Add1Icon,
  AntDesignIcon,
  CopyIcon,
  MaterialIcon,
  MoreIcon,
} from "@/components/Icons";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { SafeAreaView } from "react-native-safe-area-context";
import Text from "@/components/Text";

import AddMemberModal from "../tabs/AddMemberModal";
import DeleteMemberModal from "../tabs/DeleteMemberModal";
import EditMemberModal from "../tabs/EditMemberModal";
import { api } from "@/services/api";
import type { Member as ApiMember } from "@/services/api.types";
import { useMess } from "@/context/MessContext";

interface MemberType {
  id: string;
  name: string;
  phone: string;
  joindate: string;
}

type MeasurableView = {
  measureInWindow: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
};

const Member = () => {
  const { mess } = useMess();
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState<MemberType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [showMember, setShowMember] = useState(false);
  const [editingMember, setEditingMember] = useState<MemberType | null>(null);
  const [deletingMember, setDeletingMember] = useState<MemberType | null>(null);
  const [activeActionType, setActiveActionType] = useState<
    "edit" | "delete" | null
  >(null);
  const [popupMenu, setPopupMenu] = useState<{
    id: string;
    top: number;
    right: number;
  } | null>(null);

  const menuButtonRefs = useRef<Record<string, MeasurableView | null>>({});

  const filteredMembers = members.filter((member) =>
    member.name.toLowerCase().includes(search.toLowerCase().trim()),
  );

  const copyPhone = async (phone: string) => {
    try {
      await Clipboard.setStringAsync(phone);
      Alert.alert("Copied", "Phone number copied successfully.");
    } catch (error) {
      console.error("Error copying phone number:", error);
      Alert.alert("Error", "Unable to copy phone number.");
    }
  };

  const handleMorePress = (id: string) => {
    if (popupMenu?.id === id) {
      setPopupMenu(null);
      return;
    }

    const button = menuButtonRefs.current[id];
    if (!button) {
      setPopupMenu(null);
      return;
    }

    button.measureInWindow((x, y, width, height) => {
      const windowWidth = Dimensions.get("window").width;
      const windowHeight = Dimensions.get("window").height;
      const popupHeight = 116;
      const fitsBelow = y + height + 8 + popupHeight <= windowHeight;

      setPopupMenu({
        id,
        top: fitsBelow ? y + height + 8 : Math.max(16, y - popupHeight - 8),
        right: Math.max(16, windowWidth - (x + width)),
      });
    });
  };

  const handleSelectAction = (id: string, type: "edit" | "delete") => {
    setPopupMenu(null);
    setActiveMenuId(id);
    setActiveActionType(type);
  };

  const handleAddMember = async (name: string, phone: string, date: Date) => {
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName || !trimmedPhone) {
      Alert.alert("Required", "Please enter the member name and phone number.");
      return;
    }

    try {
      if (!mess) throw new Error("Your mess is not ready yet.");
      const saved = await api.createMember(mess.id, {
        name: trimmedName,
        phone: trimmedPhone,
        joined_on: date.toISOString().slice(0, 10),
      });
      setMembers((current) => [toMemberView(saved), ...current]);
      setSearch("");
      setActiveMenuId(null);
      setActiveActionType(null);
      setShowMember(false);
    } catch (error) {
      console.error("Error adding member:", error);
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Unable to add member.",
      );
    }
  };

  const handleEditMember = async (
    id: string,
    name: string,
    phone: string,
    date: Date,
  ) => {
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName || !trimmedPhone) {
      Alert.alert("Required", "Please enter the member name and phone number.");
      return;
    }

    try {
      const saved = await api.updateMember(id, {
        name: trimmedName,
        phone: trimmedPhone,
        joined_on: date.toISOString().slice(0, 10),
      });
      setMembers((current) =>
        current.map((member) =>
          member.id === id ? toMemberView(saved) : member,
        ),
      );
      setEditingMember(null);
      setActiveMenuId(null);
      setActiveActionType(null);
    } catch (error) {
      console.error("Error editing member:", error);
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Unable to update member.",
      );
    }
  };

  const handleDeleteMember = async (id: string) => {
    try {
      await api.deleteMember(id);
      setMembers((current) => current.filter((member) => member.id !== id));
      setDeletingMember(null);
      setActiveMenuId(null);
      setActiveActionType(null);
    } catch (error) {
      console.error("Error deleting member:", error);
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Unable to delete member.",
      );
    }
  };

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadMembers = async () => {
        if (!mess) {
          setMembers([]);
          setIsLoading(false);
          return;
        }

        setIsLoading(true);
        try {
          const data = await api.listMembers(mess.id);
          if (!isActive) return;
          setMembers(
            data.filter((member) => member.is_active).map(toMemberView),
          );
        } catch (error) {
          console.error("Error loading members:", error);
          if (isActive) {
            Alert.alert(
              "Error",
              error instanceof Error
                ? error.message
                : "Unable to load members.",
            );
          }
        } finally {
          if (isActive) setIsLoading(false);
        }
      };

      loadMembers();

      return () => {
        isActive = false;
      };
    }, [mess]),
  );

  return (
    <SafeAreaView className="flex-1 bg-100 border-300-tiny">
      <ScrollView
        className="flex-1 bg-base"
        contentContainerStyle={{ paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-1 bg-base">
          <View className="mb-5">
            <Pressable
              className="flex-row items-center border-b px-5 py-4 bg-100 border-300-tiny"
              onPress={() => router.push("../tabs/Home")}
            >
              <MaterialIcon
                name="keyboard-arrow-left"
                size={32}
                className="text-300"
              />

              <Text className="ml-3 flex-1 text-center text-xl font-semibold text-100">
                Members
              </Text>

              <View className="w-8" />
            </Pressable>
          </View>

          <View className="mx-5 my-3">
            <View className="flex-row items-center rounded-xl border px-4 py-3 bg-100 border-100">
              <MaterialIcon name="search" size={24} className="text-300" />

              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search member"
                className="ml-3 flex-1 text-base text-100 placeholder:text-primary-500"
              />
            </View>
          </View>

          <View className="mx-5 my-3">
            {isLoading ? (
              <ActivityIndicator className="py-8" />
            ) : filteredMembers.length === 0 ? (
              <View className="items-center rounded-xl border p-6 bg-100 border-100">
                <Text className="text-base text-300">No member found</Text>
              </View>
            ) : (
              filteredMembers.map((member) => {
                const isMenuOpen = activeMenuId === member.id;

                return (
                  <Swipeable
                    key={member.id}
                    containerStyle={{ marginBottom: 12 }}
                    overshootLeft={false}
                    overshootRight={false}
                    renderLeftActions={() => (
                      <Pressable
                        className="mr-2 w-[60px] items-center justify-center rounded-xl bg-success-100"
                        onPress={() => {
                          setEditingMember(member);
                        }}
                      >
                        <AntDesignIcon
                          name="edit"
                          size={20}
                          className="text-success-900"
                        />
                        <Text className="mt-1 text-[10px] font-medium text-success-900">
                          Edit
                        </Text>
                      </Pressable>
                    )}
                    renderRightActions={() => (
                      <Pressable
                        className="ml-2 w-[60px] items-center justify-center rounded-xl bg-danger-100"
                        onPress={() => setDeletingMember(member)}
                      >
                        <AntDesignIcon
                          name="delete"
                          size={20}
                          className="text-danger-800"
                        />
                        <Text className="mt-1 text-[10px] font-medium text-danger-800">
                          Delete
                        </Text>
                      </Pressable>
                    )}
                  >
                    <View className="flex-row items-center">
                      {isMenuOpen && activeActionType === "edit" && (
                        <Pressable
                          className="mr-2 h-[110px] w-[55px] items-center justify-center rounded-xl bg-success-100"
                          onPress={() => {
                            setActiveMenuId(null);
                            setActiveActionType(null);
                            setEditingMember(member);
                          }}
                        >
                          <AntDesignIcon
                            name="edit"
                            size={20}
                            className="text-success-900"
                          />
                          <Text className="mt-1 text-[10px] font-medium text-success-900">
                            Edit
                          </Text>
                        </Pressable>
                      )}

                      <View className="flex-1 flex-row items-center justify-between rounded-xl border px-4 py-5 bg-100 border-100">
                        <View className="h-[72px] w-[50px] items-center justify-center rounded-xl bg-200">
                          <Text className="text-base text-300">
                            {member.name
                              .split(" ")
                              .map((part) => part[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </Text>
                        </View>

                        <View className="ml-3 flex-1">
                          <Text className="text-base font-medium text-100-light">
                            {member.name}
                          </Text>

                          <View className="mt-1 flex-row items-center">
                            <Text className="mr-1 text-sm text-200">
                              {member.phone}
                            </Text>

                            <Pressable
                              onPress={() => copyPhone(member.phone)}
                              hitSlop={8}
                            >
                              <CopyIcon
                                width={18}
                                height={18}
                                className="text-200"
                              />
                            </Pressable>
                          </View>

                          <Text className="mt-1 text-xs text-200">
                            Joined:{" "}
                            {new Date(member.joindate).toLocaleDateString(
                              "en-GB",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              },
                            )}
                          </Text>
                        </View>

                        <Pressable
                          ref={(ref) => {
                            menuButtonRefs.current[member.id] =
                              ref as MeasurableView | null;
                          }}
                          onPress={() => handleMorePress(member.id)}
                          className="p-1"
                          hitSlop={8}
                        >
                          <MoreIcon
                            width={24}
                            height={24}
                            className="text-200"
                          />
                        </Pressable>
                      </View>

                      {isMenuOpen && activeActionType === "delete" && (
                        <Pressable
                          className="ml-2 h-[110px] w-[55px] items-center justify-center rounded-xl bg-danger-100"
                          onPress={() => {
                            setActiveMenuId(null);
                            setActiveActionType(null);
                            setDeletingMember(member);
                          }}
                        >
                          <AntDesignIcon
                            name="delete"
                            size={20}
                            className="text-danger-800"
                          />
                          <Text className="mt-1 text-[10px] font-medium text-danger-800">
                            Delete
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </Swipeable>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>

      <Pressable
        className="absolute bottom-8 right-6 h-16 w-16 items-center justify-center rounded-2xl bg-black"
        onPress={() => setShowMember(true)}
      >
        <Add1Icon width={32} height={32} className="text-inverted" />
      </Pressable>

      <EditMemberModal
        isVisible={editingMember !== null}
        member={editingMember}
        onCancel={() => setEditingMember(null)}
        onSave={handleEditMember}
      />

      <DeleteMemberModal
        isVisible={deletingMember !== null}
        member={deletingMember}
        onCancel={() => setDeletingMember(null)}
        onDelete={handleDeleteMember}
      />

      <AddMemberModal
        isVisible={showMember}
        onCancel={() => setShowMember(false)}
        onAdd={handleAddMember}
      />

      <Modal
        transparent
        visible={popupMenu !== null}
        animationType="fade"
        onRequestClose={() => setPopupMenu(null)}
      >
        <View className="flex-1">
          <Pressable
            className="absolute inset-0"
            style={{ backgroundColor: "rgba(0, 0, 0, 0.35)" }}
            onPress={() => setPopupMenu(null)}
          />

          {popupMenu && (
            <View
              style={{
                top: popupMenu.top,
                right: popupMenu.right,
                elevation: 10,
              }}
              className="absolute w-[160px] overflow-hidden rounded-xl border-2 bg-100 border-100"
            >
              <Pressable
                className="flex-row items-center px-4 py-3.5"
                onPress={() => handleSelectAction(popupMenu.id, "edit")}
              >
                <AntDesignIcon
                  name="edit"
                  size={18}
                  className="text-success-900"
                />
                <Text className="ml-3 text-base font-medium text-success-900">
                  Edit
                </Text>
              </Pressable>

              <View className="h-[1px] bg-200" />

              <Pressable
                className="flex-row items-center px-4 py-3.5"
                onPress={() => handleSelectAction(popupMenu.id, "delete")}
              >
                <AntDesignIcon
                  name="delete"
                  size={18}
                  className="text-danger-800"
                />
                <Text className="ml-3 text-base font-medium text-danger-800">
                  Delete
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default Member;

function toMemberView(member: ApiMember): MemberType {
  return {
    id: member.id,
    name: member.name,
    phone: member.phone,
    joindate: new Date(`${member.joined_on}T00:00:00`).toLocaleDateString(
      "en-US",
      {
        month: "long",
        day: "2-digit",
        year: "numeric",
      },
    ),
  };
}
