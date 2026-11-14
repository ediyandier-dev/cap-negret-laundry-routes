export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      avisos_ruta: {
        Row: {
          fecha_hora: string
          id: string
          ruta_id: string
          tipo: string
        }
        Insert: {
          fecha_hora?: string
          id?: string
          ruta_id: string
          tipo: string
        }
        Update: {
          fecha_hora?: string
          id?: string
          ruta_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "avisos_ruta_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          activo: boolean
          codigo_acceso: string | null
          created_at: string
          direccion: string
          hora_apertura: string | null
          hora_recogida: string | null
          id: string
          nombre: string
          notas: string | null
          orden: number
          orden_entrega: number | null
          pago_contado: boolean
          papel: boolean
          telefono: string
          tiene_llaves: boolean
          user_id: string
          zona: string
        }
        Insert: {
          activo?: boolean
          codigo_acceso?: string | null
          created_at?: string
          direccion?: string
          hora_apertura?: string | null
          hora_recogida?: string | null
          id?: string
          nombre: string
          notas?: string | null
          orden?: number
          orden_entrega?: number | null
          pago_contado?: boolean
          papel?: boolean
          telefono?: string
          tiene_llaves?: boolean
          user_id?: string
          zona?: string
        }
        Update: {
          activo?: boolean
          codigo_acceso?: string | null
          created_at?: string
          direccion?: string
          hora_apertura?: string | null
          hora_recogida?: string | null
          id?: string
          nombre?: string
          notas?: string | null
          orden?: number
          orden_entrega?: number | null
          pago_contado?: boolean
          papel?: boolean
          telefono?: string
          tiene_llaves?: boolean
          user_id?: string
          zona?: string
        }
        Relationships: []
      }
      documentos_nomina: {
        Row: {
          archivo: string
          chofer_id: string
          created_at: string
          firma: string | null
          firma_posicion: Json | null
          firmado_at: string | null
          id: string
          mes: string
          nombre_archivo: string
          tipo: string
        }
        Insert: {
          archivo: string
          chofer_id: string
          created_at?: string
          firma?: string | null
          firma_posicion?: Json | null
          firmado_at?: string | null
          id?: string
          mes: string
          nombre_archivo?: string
          tipo?: string
        }
        Update: {
          archivo?: string
          chofer_id?: string
          created_at?: string
          firma?: string | null
          firma_posicion?: Json | null
          firmado_at?: string | null
          id?: string
          mes?: string
          nombre_archivo?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_nomina_chofer_id_fkey"
            columns: ["chofer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_nomina_chofer_id_fkey"
            columns: ["chofer_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      fotos: {
        Row: {
          fecha_hora: string
          id: string
          parada_id: string | null
          reparto_id: string | null
          tipo: string
          url: string
          user_id: string
        }
        Insert: {
          fecha_hora?: string
          id?: string
          parada_id?: string | null
          reparto_id?: string | null
          tipo: string
          url: string
          user_id?: string
        }
        Update: {
          fecha_hora?: string
          id?: string
          parada_id?: string | null
          reparto_id?: string | null
          tipo?: string
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fotos_parada_id_fkey"
            columns: ["parada_id"]
            isOneToOne: false
            referencedRelation: "paradas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fotos_reparto_id_fkey"
            columns: ["reparto_id"]
            isOneToOne: false
            referencedRelation: "repartos"
            referencedColumns: ["id"]
          },
        ]
      }
      jornadas: {
        Row: {
          chofer: string | null
          fecha: string
          hora_llegada: string | null
          hora_salida: string | null
          id: string
          matricula: string | null
          user_id: string
        }
        Insert: {
          chofer?: string | null
          fecha: string
          hora_llegada?: string | null
          hora_salida?: string | null
          id?: string
          matricula?: string | null
          user_id?: string
        }
        Update: {
          chofer?: string | null
          fecha?: string
          hora_llegada?: string | null
          hora_salida?: string | null
          id?: string
          matricula?: string | null
          user_id?: string
        }
        Relationships: []
      }
      paradas: {
        Row: {
          carros_cargados: boolean
          cliente_id: string
          cliente_nombre: string
          codigo_acceso: string | null
          completada: boolean
          direccion: string
          entran_carros: number
          entran_carros_n: number
          entran_sacas: number
          entran_sacas_n: number
          hora_apertura: string | null
          hora_completada: string | null
          hora_inicio: string | null
          hora_recogida: string | null
          id: string
          notas_admin: string
          observaciones: string
          orden: number
          orden_entrega: number | null
          pago_contado: boolean
          papel: boolean
          recogida: boolean
          ruta_id: string
          sacas_cargadas: boolean
          salen_carros: number
          salen_carros_n: number
          salen_sacas: number
          salen_sacas_n: number
          telefono: string
          tiene_llaves: boolean
          zona: string
        }
        Insert: {
          carros_cargados?: boolean
          cliente_id: string
          cliente_nombre?: string
          codigo_acceso?: string | null
          completada?: boolean
          direccion?: string
          entran_carros?: number
          entran_carros_n?: number
          entran_sacas?: number
          entran_sacas_n?: number
          hora_apertura?: string | null
          hora_completada?: string | null
          hora_inicio?: string | null
          hora_recogida?: string | null
          id?: string
          notas_admin?: string
          observaciones?: string
          orden?: number
          orden_entrega?: number | null
          pago_contado?: boolean
          papel?: boolean
          recogida?: boolean
          ruta_id: string
          sacas_cargadas?: boolean
          salen_carros?: number
          salen_carros_n?: number
          salen_sacas?: number
          salen_sacas_n?: number
          telefono?: string
          tiene_llaves?: boolean
          zona?: string
        }
        Update: {
          carros_cargados?: boolean
          cliente_id?: string
          cliente_nombre?: string
          codigo_acceso?: string | null
          completada?: boolean
          direccion?: string
          entran_carros?: number
          entran_carros_n?: number
          entran_sacas?: number
          entran_sacas_n?: number
          hora_apertura?: string | null
          hora_completada?: string | null
          hora_inicio?: string | null
          hora_recogida?: string | null
          id?: string
          notas_admin?: string
          observaciones?: string
          orden?: number
          orden_entrega?: number | null
          pago_contado?: boolean
          papel?: boolean
          recogida?: boolean
          ruta_id?: string
          sacas_cargadas?: boolean
          salen_carros?: number
          salen_carros_n?: number
          salen_sacas?: number
          salen_sacas_n?: number
          telefono?: string
          tiene_llaves?: boolean
          zona?: string
        }
        Relationships: [
          {
            foreignKeyName: "paradas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paradas_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          email: string
          id: string
          nombre: string
        }
        Insert: {
          email?: string
          id: string
          nombre?: string
        }
        Update: {
          email?: string
          id?: string
          nombre?: string
        }
        Relationships: []
      }
      repartos: {
        Row: {
          cliente_id: string
          entran_carros: number
          entran_sacas: number
          fecha: string
          hecho: boolean
          id: string
          observaciones: string | null
          papel: boolean
          recogida: boolean
          salen_carros: number
          salen_sacas: number
          updated_at: string
          user_id: string
        }
        Insert: {
          cliente_id: string
          entran_carros?: number
          entran_sacas?: number
          fecha: string
          hecho?: boolean
          id?: string
          observaciones?: string | null
          papel?: boolean
          recogida?: boolean
          salen_carros?: number
          salen_sacas?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          cliente_id?: string
          entran_carros?: number
          entran_sacas?: number
          fecha?: string
          hecho?: boolean
          id?: string
          observaciones?: string | null
          papel?: boolean
          recogida?: boolean
          salen_carros?: number
          salen_sacas?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "repartos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      rutas: {
        Row: {
          chofer_id: string
          created_at: string
          created_by: string
          estado: string
          fecha: string
          hora_llegada: string | null
          hora_regreso: string | null
          hora_salida: string | null
          id: string
          matricula: string
        }
        Insert: {
          chofer_id: string
          created_at?: string
          created_by?: string
          estado?: string
          fecha: string
          hora_llegada?: string | null
          hora_regreso?: string | null
          hora_salida?: string | null
          id?: string
          matricula?: string
        }
        Update: {
          chofer_id?: string
          created_at?: string
          created_by?: string
          estado?: string
          fecha?: string
          hora_llegada?: string | null
          hora_regreso?: string | null
          hora_salida?: string | null
          id?: string
          matricula?: string
        }
        Relationships: [
          {
            foreignKeyName: "rutas_chofer_id_fkey"
            columns: ["chofer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutas_chofer_id_fkey"
            columns: ["chofer_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehiculos: {
        Row: {
          activo: boolean
          chofer_id: string | null
          created_at: string
          id: string
          matricula: string
          tipo: string
        }
        Insert: {
          activo?: boolean
          chofer_id?: string | null
          created_at?: string
          id?: string
          matricula: string
          tipo?: string
        }
        Update: {
          activo?: boolean
          chofer_id?: string | null
          created_at?: string
          id?: string
          matricula?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehiculos_chofer_id_fkey"
            columns: ["chofer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehiculos_chofer_id_fkey"
            columns: ["chofer_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      usuarios: {
        Row: {
          email: string | null
          id: string | null
          nombre: string | null
          rol: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      crear_ruta_csv: {
        Args: {
          _chofer: string
          _fecha: string
          _filas: Json
          _matricula: string
        }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      reordenar_paradas_ruta: {
        Args: { _ids: string[]; _ruta: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "chofer"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "chofer"],
    },
  },
} as const
